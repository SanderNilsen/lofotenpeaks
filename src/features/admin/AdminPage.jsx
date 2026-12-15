import { AdminPlanningFields } from './AdminPlanningFields.jsx';
import {
  MAX_IMAGE_SIZE_BYTES,
  MAX_GPX_SIZE_BYTES,
  MIN_CHECK_IN_RADIUS_METERS,
  MAX_CHECK_IN_RADIUS_METERS,
  initialForm,
  initialGalleryMeta,
  slugify,
  toNumber,
  linesFromText,
  formFromGuide,
  galleryFromGuide,
  hasNorwegianTranslation,
  isNorwegianTranslationComplete,
  hasNorwegianFormContent,
  assertFileSize,
  validateGuidePayload,
  getStorageFileName,
  getImageReference,
  imageMatchesPath,
  getSavedGpxStatus,
} from './adminForms.js';
import {
  Page,
  Header,
  Eyebrow,
  AdminStats,
  AdminLayout,
  WorkspaceTabs,
  Panel,
  ModerationPanel,
  GuidePanel,
  EditorPanel,
  ToolRow,
  GuideTools,
  GuideStatus,
  SearchField,
  GuideFilterRow,
  GuideList,
  GuideButton,
  GuideMeta,
  EmptyState,
  EditorHeader,
  SectionNav,
  Form,
  Fieldset,
  SectionIntro,
  Grid,
  Field,
  FullField,
  RadiusControls,
  ButtonRow,
  Button,
  SecondaryButton,
  DangerButton,
  DangerZone,
  SaveBar,
  SaveSummary,
  IconButton,
  Message,
  EditorStatus,
  AccountLink,
  UploadNote,
  UploadControls,
  SmallTextarea,
  GalleryManager,
  GalleryItem,
  GalleryThumb,
  GalleryFields,
  GalleryActions,
  HeroChoice,
  GalleryFileName,
  SavedAsset,
  HeroPreview,
  HeroPreviewImage,
  ToggleField,
  StatusPill,
  TranslationPill,
  TranslationStatus,
} from './adminStyles.js';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Eye,
  EyeOff,
  FileUp,
  ImagePlus,
  Lock,
  MessageSquareWarning,
  Mountain,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Seo } from '../../components/common/Seo.jsx';
import {
  addAdminTrailImage,
  createAdminMountainGuide,
  deleteAdminMountainGuide,
  deleteAdminTrailGpx,
  deleteAdminTrailImage,
  getAdminMountainGuides,
  getIsAdmin,
  setAdminMountainGuidePublished,
  updateAdminTrailImage,
  updateAdminRouteReview,
  updateAdminMountainGuide,
  upsertAdminGuideTranslation,
  upsertAdminTrailImageTranslations,
  uploadAdminMountainImage,
  uploadAdminTrailGpx,
} from '../../lib/supabase/api.js';
import { getRoutePointCount, parseGpxToLineString } from '../../lib/gpx.js';
import { getGuidePath } from '../../lib/urlSafety.js';
import { useAuth } from '../auth/AuthProvider.jsx';
import { AdminModerationPanel } from './AdminModerationPanel.jsx';
import { SummitCoordinatePicker } from './SummitCoordinatePicker.jsx';

export function AdminPage() {
  const { isConfigured, isLoading: authIsLoading, user } = useAuth();
  const editorRef = useRef(null);
  const galleryImagesInputRef = useRef(null);
  const gpxInputRef = useRef(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isCheckingAdmin, setIsCheckingAdmin] = useState(false);
  const [workspaceView, setWorkspaceView] = useState('guides');
  const [mode, setMode] = useState('create');
  const [guides, setGuides] = useState([]);
  const [guideQuery, setGuideQuery] = useState('');
  const [guideVisibility, setGuideVisibility] = useState('all');
  const [guidesStatus, setGuidesStatus] = useState({ type: 'idle', message: '' });
  const [selectedMountainId, setSelectedMountainId] = useState('');
  const [form, setForm] = useState(initialForm);
  const [savedForm, setSavedForm] = useState(initialForm);
  const [galleryImages, setGalleryImages] = useState([]);
  const [galleryImagePreviews, setGalleryImagePreviews] = useState([]);
  const [existingGalleryImages, setExistingGalleryImages] = useState([]);
  const [savedGalleryImages, setSavedGalleryImages] = useState([]);
  const [galleryMeta, setGalleryMeta] = useState(initialGalleryMeta);
  const [heroNewImageIndex, setHeroNewImageIndex] = useState(null);
  const [gpxFile, setGpxFile] = useState(null);
  const [routeGeojson, setRouteGeojson] = useState(null);
  const [gpxStatus, setGpxStatus] = useState({ type: 'idle', message: '' });
  const [status, setStatus] = useState({ type: 'idle', message: '' });

  const selectedGuide = useMemo(
    () => guides.find((guide) => guide.mountain.id === selectedMountainId),
    [guides, selectedMountainId],
  );
  const previewSlug = useMemo(() => form.slug || slugify(form.name), [form.name, form.slug]);
  const existingImageCount = existingGalleryImages.length;
  const selectedNewHeroIndex = useMemo(() => {
    if (galleryImages.length === 0) {
      return null;
    }

    return Number.isInteger(heroNewImageIndex) &&
      heroNewImageIndex >= 0 &&
      heroNewImageIndex < galleryImages.length
      ? heroNewImageIndex
      : null;
  }, [galleryImages.length, heroNewImageIndex]);
  const currentHeroGalleryImage = useMemo(
    () => existingGalleryImages.find((image) => imageMatchesPath(image, form.heroImagePath)),
    [existingGalleryImages, form.heroImagePath],
  );
  const filteredGuides = useMemo(() => {
    const query = guideQuery.trim().toLowerCase();

    return guides.filter((guide) => {
      const matchesVisibility =
        guideVisibility === 'all' ||
        (guideVisibility === 'published' && guide.mountain.published) ||
        (guideVisibility === 'draft' && !guide.mountain.published);
      const searchableText = [
        guide.mountain.name,
        guide.mountain.region,
        guide.mountain.slug,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return matchesVisibility && (!query || searchableText.includes(query));
    });
  }, [guideQuery, guideVisibility, guides]);
  const publishedGuideCount = guides.filter((guide) => guide.mountain.published).length;
  const draftGuideCount = guides.length - publishedGuideCount;
  const hasUnsavedChanges = useMemo(
    () =>
      JSON.stringify(form) !== JSON.stringify(savedForm) ||
      JSON.stringify(existingGalleryImages) !== JSON.stringify(savedGalleryImages) ||
      JSON.stringify(galleryMeta) !== JSON.stringify(initialGalleryMeta) ||
      Boolean(heroNewImageIndex !== null || galleryImages.length > 0 || gpxFile),
    [
      existingGalleryImages,
      form,
      galleryImages.length,
      galleryMeta,
      gpxFile,
      heroNewImageIndex,
      savedForm,
      savedGalleryImages,
    ],
  );
  const saveSummary =
    status.type === 'loading'
      ? 'Saving changes…'
      : status.type === 'error'
        ? status.message
        : hasUnsavedChanges
          ? 'Unsaved changes'
          : status.type === 'success'
            ? status.message
            : mode === 'edit'
              ? 'No unsaved changes'
              : 'Ready for a new guide';
  const galleryUploadSummary =
    galleryImages.length > 0
      ? `${galleryImages.length} new image${galleryImages.length === 1 ? '' : 's'} selected. They upload when you ${
          mode === 'edit' ? 'update' : 'create'
        } the guide.${
          selectedNewHeroIndex !== null
            ? ` ${galleryImages[selectedNewHeroIndex]?.name ?? 'One selected image'} will be used as the hero.`
            : ' Choose one below if it should replace the current hero.'
        }`
      : `${existingImageCount} gallery image${existingImageCount === 1 ? '' : 's'} saved for this guide.`;

  const loadGuides = useCallback(async () => {
    setGuidesStatus({ type: 'loading', message: '' });

    try {
      const nextGuides = await getAdminMountainGuides();
      setGuides(nextGuides);
      setGuidesStatus({ type: 'success', message: '' });
      return nextGuides;
    } catch (error) {
      setGuidesStatus({ type: 'error', message: error.message });
      return [];
    }
  }, []);

  useEffect(() => {
    if (!isConfigured || !user) {
      setIsAdmin(false);
      return undefined;
    }

    let isMounted = true;
    setIsCheckingAdmin(true);

    getIsAdmin()
      .then((value) => {
        if (isMounted) {
          setIsAdmin(value);
        }
      })
      .catch((error) => {
        if (isMounted) {
          setStatus({ type: 'error', message: error.message });
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsCheckingAdmin(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isConfigured, user]);

  useEffect(() => {
    if (isAdmin) {
      loadGuides();
    }
  }, [isAdmin, loadGuides]);

  useEffect(() => {
    const previews = galleryImages.map((file, index) => ({
      index,
      name: file.name,
      src: URL.createObjectURL(file),
    }));

    setGalleryImagePreviews(previews);

    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview.src));
    };
  }, [galleryImages]);

  useEffect(() => {
    if (!hasUnsavedChanges) {
      return undefined;
    }

    function handleBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  function updateField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'name' && !current.slug && mode === 'create' ? { slug: slugify(value) } : {}),
    }));
  }

  function clearUploadInputs() {
    if (galleryImagesInputRef.current) {
      galleryImagesInputRef.current.value = '';
    }

    if (gpxInputRef.current) {
      gpxInputRef.current.value = '';
    }
  }

  function updateGalleryMeta(name, value) {
    setGalleryMeta((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleSelectExistingHeroImage(image) {
    setHeroNewImageIndex(null);
    updateField('heroImagePath', getImageReference(image));
    setStatus({ type: 'idle', message: '' });
  }

  function handleSelectNewHeroImage(index) {
    setHeroNewImageIndex(index);
    setStatus({ type: 'idle', message: '' });
  }

  function updateExistingGalleryImage(imageId, field, value) {
    setExistingGalleryImages((current) =>
      current.map((image) => (image.id === imageId ? { ...image, [field]: value } : image)),
    );
  }

  function moveExistingGalleryImage(index, direction) {
    setExistingGalleryImages((current) => {
      const nextIndex = index + direction;

      if (nextIndex < 0 || nextIndex >= current.length) {
        return current;
      }

      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(nextIndex, 0, item);

      return next.map((image, imageIndex) => ({
        ...image,
        sortOrder: (imageIndex + 1) * 10,
      }));
    });
  }

  async function handleGpxChange(file) {
    setGpxFile(null);
    setRouteGeojson(null);

    if (!file) {
      setGpxStatus({ type: 'idle', message: '' });
      return;
    }

    try {
      assertFileSize(file, MAX_GPX_SIZE_BYTES, 'GPX file');
      const text = await file.text();
      const parsedRoute = parseGpxToLineString(text);

      setGpxFile(file);
      setRouteGeojson(parsedRoute);
      setGpxStatus({
        type: 'success',
        message: `${getRoutePointCount(parsedRoute)} route points ready to save.`,
      });
    } catch (error) {
      setGpxStatus({ type: 'error', message: error.message });
      if (gpxInputRef.current) {
        gpxInputRef.current.value = '';
      }
    }
  }

  function handleGalleryImagesChange(fileList) {
    try {
      const files = [...(fileList ?? [])];
      files.forEach((file) => assertFileSize(file, MAX_IMAGE_SIZE_BYTES, 'Gallery image'));
      setGalleryImages(files);
      setHeroNewImageIndex(files.length > 0 && (mode === 'create' || !form.heroImagePath) ? 0 : null);
      setStatus({ type: 'idle', message: '' });
    } catch (error) {
      setGalleryImages([]);
      setGalleryMeta(initialGalleryMeta);
      setHeroNewImageIndex(null);
      if (galleryImagesInputRef.current) {
        galleryImagesInputRef.current.value = '';
      }
      setStatus({ type: 'error', message: error.message });
    }
  }

  function scrollEditorToTop() {
    window.requestAnimationFrame(() => {
      editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function canReplaceEditor() {
    if (status.type === 'loading') {
      return false;
    }

    return (
      !hasUnsavedChanges ||
      window.confirm('You have unsaved changes. Discard them and continue?')
    );
  }

  function startCreate() {
    if (!canReplaceEditor()) {
      return;
    }

    setMode('create');
    setSelectedMountainId('');
    setForm(initialForm);
    setSavedForm(initialForm);
    setGalleryImages([]);
    setExistingGalleryImages([]);
    setSavedGalleryImages([]);
    setGalleryMeta(initialGalleryMeta);
    setHeroNewImageIndex(null);
    setGpxFile(null);
    setRouteGeojson(null);
    setGpxStatus({ type: 'idle', message: '' });
    setStatus({ type: 'idle', message: '' });
    clearUploadInputs();
    scrollEditorToTop();
  }

  function startEdit(guide) {
    if (mode === 'edit' && guide.mountain.id === selectedMountainId) {
      scrollEditorToTop();
      return;
    }

    if (!canReplaceEditor()) {
      return;
    }

    const nextForm = formFromGuide(guide);
    const nextGalleryImages = galleryFromGuide(guide);

    setMode('edit');
    setSelectedMountainId(guide.mountain.id);
    setForm(nextForm);
    setSavedForm(nextForm);
    setGalleryImages([]);
    setExistingGalleryImages(nextGalleryImages);
    setSavedGalleryImages(nextGalleryImages);
    setGalleryMeta(initialGalleryMeta);
    setHeroNewImageIndex(null);
    setGpxFile(null);
    setRouteGeojson(null);
    setGpxStatus(getSavedGpxStatus(guide));
    setStatus({ type: 'idle', message: '' });
    clearUploadInputs();
    scrollEditorToTop();
  }

  function discardChanges() {
    setForm(savedForm);
    setGalleryImages([]);
    setExistingGalleryImages(savedGalleryImages);
    setGalleryMeta(initialGalleryMeta);
    setHeroNewImageIndex(null);
    setGpxFile(null);
    setRouteGeojson(null);
    setGpxStatus(mode === 'edit' ? getSavedGpxStatus(selectedGuide) : { type: 'idle', message: '' });
    setStatus({ type: 'idle', message: '' });
    clearUploadInputs();
  }

  function createPayload(heroImagePath, gpxStoragePath) {
    const slug = previewSlug;
    const guide = {
      ...(mode === 'edit' && selectedGuide?.trail?.guide?.editorial
        ? { editorial: selectedGuide.trail.guide.editorial } : {}),
      parking: form.parking.trim(),
      trailhead: form.trailhead.trim(),
      bestSeason: form.bestSeason.trim(),
      suitableFor: form.suitableFor.trim(),
      gearNotes: form.gearNotes.trim(),
      access: form.access.trim(),
      beforeYouGo: linesFromText(form.beforeYouGo),
    };

    return {
      id: form.mountainId || slug,
      trailId: form.trailId || slug,
      slug,
      name: form.name.trim(),
      region: form.region.trim(),
      heightMeters: toNumber(form.heightMeters),
      checkInRadiusMeters: toNumber(form.checkInRadiusMeters),
      checkInPoints: toNumber(form.checkInPoints),
      summitLat: toNumber(form.summitLat),
      summitLng: toNumber(form.summitLng),
      difficulty: form.difficulty,
      summary: form.summary.trim(),
      description: form.description.trim(),
      weatherLocationId: form.weatherLocationId,
      heroImagePath,
      lengthKm: toNumber(form.lengthKm),
      elevationGainMeters: toNumber(form.elevationGainMeters),
      estimatedDuration: form.estimatedDuration.trim(),
      routeNote: form.routeNote.trim(),
      routeGeojson,
      gpxStoragePath,
      safetyNotes: linesFromText(form.safetyNotes),
      reviewStatus: form.reviewStatus,
      lastReviewedAt: form.lastReviewedAt,
      reviewedBy: form.reviewedBy.trim(),
      nextReviewDue: form.nextReviewDue,
      guide,
    };
  }

  function createNorwegianTranslationPayload({ mountainId, trailId, images = [] }) {
    const guide = {
      parking: form.nbParking.trim(),
      trailhead: form.nbTrailhead.trim(),
      bestSeason: form.nbBestSeason.trim(),
      suitableFor: form.nbSuitableFor.trim(),
      gearNotes: form.nbGearNotes.trim(),
      access: form.nbAccess.trim(),
      beforeYouGo: linesFromText(form.nbBeforeYouGo),
    };

    return {
      mountainId,
      trailId,
      locale: 'nb',
      mountain: {
        summary: form.nbSummary.trim(),
        description: form.nbDescription.trim(),
        seoTitle: form.nbSeoTitle.trim(),
        seoDescription: form.nbSeoDescription.trim(),
      },
      trail: {
        summary: form.nbSummary.trim(),
        description: form.nbDescription.trim(),
        estimatedDuration: form.nbEstimatedDuration.trim(),
        routeNote: form.nbRouteNote.trim(),
        safetyNotes: linesFromText(form.nbSafetyNotes),
        guide,
        seoTitle: form.nbSeoTitle.trim(),
        seoDescription: form.nbSeoDescription.trim(),
      },
      images: images.map((image) => ({
        trailImageId: image.id ?? image.trailImageId,
        alt: image.nbAlt ?? '',
      })),
    };
  }

  async function uploadGalleryImageFiles({ slug }) {
    const uploadedImages = [];

    for (const [index, file] of galleryImages.entries()) {
      const filePath = await uploadAdminMountainImage({ file, slug });

      uploadedImages.push({
        filePath,
        alt: galleryMeta.alt.trim() || `${form.name.trim()} trail view`,
        nbAlt: galleryMeta.nbAlt.trim(),
        source: galleryMeta.source.trim(),
        license: galleryMeta.license.trim(),
        creditUrl: galleryMeta.creditUrl.trim(),
        sortOrder: (existingImageCount + index + 1) * 10,
      });
    }

    return uploadedImages;
  }

  async function saveGalleryImages({ trailId, uploadedImages }) {
    const savedImages = [];

    for (const image of uploadedImages) {
      const id = await addAdminTrailImage({
        trailId,
        filePath: image.filePath,
        alt: image.alt,
        source: image.source,
        license: image.license,
        creditUrl: image.creditUrl,
        sortOrder: image.sortOrder,
      });

      savedImages.push({ ...image, id });
    }

    return savedImages;
  }

  async function saveExistingGalleryImages() {
    await Promise.all(
      existingGalleryImages.map((image, index) =>
        updateAdminTrailImage({
          ...image,
          sortOrder: (index + 1) * 10,
        }),
      ),
    );
  }

  async function handleSaveGalleryChanges() {
    setStatus({ type: 'loading', message: '' });

    try {
      await saveExistingGalleryImages();
      await upsertAdminTrailImageTranslations({
        locale: 'nb',
        images: existingGalleryImages.map((image) => ({
          trailImageId: image.id,
          alt: image.nbAlt,
        })),
      });
      const nextGuides = await loadGuides();
      const savedGuide = nextGuides.find((guide) => guide.mountain.id === form.mountainId);

      if (savedGuide) {
        const nextGalleryImages = galleryFromGuide(savedGuide);
        setExistingGalleryImages(nextGalleryImages);
        setSavedGalleryImages(nextGalleryImages);
      } else {
        setSavedGalleryImages(existingGalleryImages);
      }

      setStatus({
        type: 'success',
        message:
          form.heroImagePath !== savedForm.heroImagePath
            ? 'Gallery changes saved. Click Update guide to save the hero image change.'
            : 'Gallery changes saved.',
      });
    } catch (error) {
      setStatus({ type: 'error', message: error.message });
    }
  }

  async function handleDeleteGalleryImage(image) {
    if (imageMatchesPath(image, form.heroImagePath) || imageMatchesPath(image, savedForm.heroImagePath)) {
      setStatus({
        type: 'error',
        message: 'Choose and update another hero image before deleting this photo.',
      });
      return;
    }

    const shouldDelete = window.confirm('Delete this image from the public guide?');

    if (!shouldDelete) {
      return;
    }

    setStatus({ type: 'loading', message: '' });

    try {
      await deleteAdminTrailImage(image);
      setExistingGalleryImages((current) => current.filter((currentImage) => currentImage.id !== image.id));
      setSavedGalleryImages((current) => current.filter((currentImage) => currentImage.id !== image.id));
      setStatus({ type: 'success', message: 'Gallery image deleted.' });
    } catch (error) {
      setStatus({ type: 'error', message: error.message });
    }
  }

  async function handleDeleteSavedGpx() {
    const trailId = selectedGuide?.trail?.id ?? form.trailId;
    const storagePath = selectedGuide?.trail?.gpxStoragePath;
    const shouldDelete = window.confirm(
      'Remove the saved GPX route from this guide? This happens immediately. The public map will fall back to the start and summit line until a new GPX is uploaded.',
    );

    if (!shouldDelete) {
      return;
    }

    if (!trailId) {
      setStatus({ type: 'error', message: 'No saved trail was found for this GPX route.' });
      return;
    }

    if (
      hasUnsavedChanges &&
      !window.confirm(
        'You have unsaved form changes. The GPX will be removed immediately, while your current form edits stay in the editor. Continue?',
      )
    ) {
      return;
    }

    const shouldRefreshForm = !hasUnsavedChanges;

    setStatus({ type: 'loading', message: '' });

    try {
      await deleteAdminTrailGpx({ trailId, storagePath });
      const nextGuides = await loadGuides();
      const savedGuide = nextGuides.find((guide) => guide.mountain.id === form.mountainId);

      if (savedGuide && shouldRefreshForm) {
        const nextForm = formFromGuide(savedGuide);
        setForm(nextForm);
        setSavedForm(nextForm);
      }

      setGpxFile(null);
      setRouteGeojson(null);
      setGpxStatus(savedGuide ? getSavedGpxStatus(savedGuide) : { type: 'idle', message: '' });

      if (gpxInputRef.current) {
        gpxInputRef.current.value = '';
      }

      setStatus({ type: 'success', message: 'Saved GPX route removed.' });
    } catch (error) {
      setStatus({ type: 'error', message: error.message });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus({ type: 'loading', message: '' });

    try {
      if (gpxStatus.type === 'error') {
        throw new Error('Fix or clear the GPX file before saving.');
      }

      const slug = previewSlug;
      const preflightHeroImagePath = selectedNewHeroIndex !== null ? 'pending-upload' : form.heroImagePath;
      const preflightPayload = createPayload(preflightHeroImagePath, undefined);
      validateGuidePayload(preflightPayload);

      const uploadedGalleryImages = await uploadGalleryImageFiles({ slug });
      const heroImagePath =
        selectedNewHeroIndex !== null
          ? uploadedGalleryImages[selectedNewHeroIndex]?.filePath
          : form.heroImagePath;
      const gpxStoragePath = gpxFile ? await uploadAdminTrailGpx({ file: gpxFile, slug }) : undefined;
      const payload = createPayload(heroImagePath, gpxStoragePath);
      validateGuidePayload(payload);
      const result =
        mode === 'edit'
          ? await updateAdminMountainGuide(payload)
          : await createAdminMountainGuide(payload);
      const trailId = result?.trail_id ?? payload.trailId;

      await setAdminMountainGuidePublished({
        mountainId: payload.id,
        trailId,
        published: form.published,
      });

      await updateAdminRouteReview({
        trailId,
        reviewStatus: form.reviewStatus,
        lastReviewedAt: form.lastReviewedAt,
        reviewedBy: form.reviewedBy,
        nextReviewDue: form.nextReviewDue,
      });

      const savedUploadedImages = await saveGalleryImages({ trailId, uploadedImages: uploadedGalleryImages });
      if (mode === 'edit') {
        await saveExistingGalleryImages();
      }

      if (hasNorwegianFormContent(form) || hasNorwegianTranslation(selectedGuide)) {
        await upsertAdminGuideTranslation(
          createNorwegianTranslationPayload({
            mountainId: payload.id,
            trailId,
            images: [...existingGalleryImages, ...savedUploadedImages],
          }),
        );
      }

      const nextGuides = await loadGuides();
      const savedGuide = nextGuides.find((guide) => guide.mountain.id === payload.id);

      if (savedGuide) {
        const nextForm = formFromGuide(savedGuide);
        const nextGalleryImages = galleryFromGuide(savedGuide);
        setForm(nextForm);
        setSavedForm(nextForm);
        setSelectedMountainId(savedGuide.mountain.id);
        setMode('edit');
        setExistingGalleryImages(nextGalleryImages);
        setSavedGalleryImages(nextGalleryImages);
      } else {
        setForm(initialForm);
        setSavedForm(initialForm);
        setSelectedMountainId('');
        setMode('create');
        setExistingGalleryImages([]);
        setSavedGalleryImages([]);
      }

      setGalleryImages([]);
      setGalleryMeta(initialGalleryMeta);
      setHeroNewImageIndex(null);
      setGpxFile(null);
      setRouteGeojson(null);
      setGpxStatus(savedGuide ? getSavedGpxStatus(savedGuide) : { type: 'idle', message: '' });
      clearUploadInputs();
      setStatus({
        type: 'success',
        message: form.published
          ? mode === 'edit'
            ? `Mountain guide updated. Open /mountains/${slug} to review it.`
            : `Mountain guide created. Open /mountains/${slug} to review it.`
          : mode === 'edit'
            ? 'Mountain guide updated and saved as draft.'
            : 'Mountain guide created and saved as draft.',
      });
    } catch (error) {
      setStatus({ type: 'error', message: error.message });
    }
  }

  async function handleDeleteGuide() {
    const shouldDelete = window.confirm(
      `Delete ${form.name}? This removes the mountain, trail, gallery records, comments, and check-ins connected to it. Use draft mode instead if you only want to hide it from the public site.`,
    );

    if (!shouldDelete) {
      return;
    }

    setStatus({ type: 'loading', message: '' });

    try {
      const deletedName = form.name;
      await deleteAdminMountainGuide({ mountainId: form.mountainId });
      await loadGuides();
      setMode('create');
      setSelectedMountainId('');
      setForm(initialForm);
      setSavedForm(initialForm);
      setGalleryImages([]);
      setExistingGalleryImages([]);
      setSavedGalleryImages([]);
      setGalleryMeta(initialGalleryMeta);
      setHeroNewImageIndex(null);
      setGpxFile(null);
      setRouteGeojson(null);
      setGpxStatus({ type: 'idle', message: '' });
      clearUploadInputs();
      setStatus({ type: 'success', message: `${deletedName} was deleted.` });
    } catch (error) {
      setStatus({ type: 'error', message: error.message });
    }
  }

  return (
    <Page>
      <Seo
        title="Admin"
        description="Admin tools for adding and managing Lofoten Peaks mountain guides."
        noIndex
      />
      <Header>
        <div>
          <Eyebrow>
            <ShieldCheck size={15} aria-hidden="true" /> Publishing workspace
          </Eyebrow>
          <h1>Mountain guide admin</h1>
          <p>Create, review, and publish the hiking information shown across Lofoten Peaks.</p>
        </div>
        {isConfigured && !authIsLoading && user && !isCheckingAdmin && isAdmin && (
          <AdminStats aria-label="Guide publishing summary">
            <div>
              <dt>Guides</dt>
              <dd>{guides.length}</dd>
            </div>
            <div>
              <dt>Published</dt>
              <dd>{publishedGuideCount}</dd>
            </div>
            <div>
              <dt>Drafts</dt>
              <dd>{draftGuideCount}</dd>
            </div>
          </AdminStats>
        )}
      </Header>

      {!isConfigured && (
        <Panel>
          <Message>The administration service is temporarily unavailable.</Message>
        </Panel>
      )}

      {isConfigured && authIsLoading && (
        <Panel>
          <Message>Checking account...</Message>
        </Panel>
      )}

      {isConfigured && !authIsLoading && !user && (
        <Panel>
          <h2>
            <Lock size={18} aria-hidden="true" /> Sign In Required
          </h2>
          <Message>Use your account before opening admin tools.</Message>
          <AccountLink to="/account">
            <Lock size={18} aria-hidden="true" /> Sign in
          </AccountLink>
        </Panel>
      )}

      {isConfigured && !authIsLoading && user && isCheckingAdmin && (
        <Panel>
          <Message>Checking admin access...</Message>
        </Panel>
      )}

      {isConfigured && !authIsLoading && user && !isCheckingAdmin && !isAdmin && (
        <Panel>
          <h2>
            <Lock size={18} aria-hidden="true" /> Admin Access Required
          </h2>
          <Message $error>
            Your account is signed in, but it has not been added to public.admin_users yet.
          </Message>
        </Panel>
      )}

      {isConfigured && !authIsLoading && user && !isCheckingAdmin && isAdmin && (
        <WorkspaceTabs role="tablist" aria-label="Admin workspace">
          <button
            type="button"
            role="tab"
            aria-selected={workspaceView === 'guides'}
            onClick={() => setWorkspaceView('guides')}
          >
            <Mountain size={17} aria-hidden="true" /> Mountain guides
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={workspaceView === 'moderation'}
            onClick={() => setWorkspaceView('moderation')}
          >
            <MessageSquareWarning size={17} aria-hidden="true" /> Community review
          </button>
        </WorkspaceTabs>
      )}

      {isConfigured && !authIsLoading && user && !isCheckingAdmin && isAdmin && workspaceView === 'guides' && (
        <AdminLayout>
          <GuidePanel>
            <ToolRow>
              <h2>
                <Mountain size={18} aria-hidden="true" /> Guide library
              </h2>
              <ButtonRow>
                <SecondaryButton
                  type="button"
                  disabled={guidesStatus.type === 'loading' || status.type === 'loading'}
                  onClick={loadGuides}
                >
                  <RefreshCw size={16} aria-hidden="true" /> Refresh
                </SecondaryButton>
                <Button type="button" disabled={status.type === 'loading'} onClick={startCreate}>
                  <Plus size={16} aria-hidden="true" /> New
                </Button>
              </ButtonRow>
            </ToolRow>
            <GuideTools>
              <SearchField>
                <span>Find a guide</span>
                <Search size={17} aria-hidden="true" />
                <input
                  type="search"
                  maxLength="100"
                  value={guideQuery}
                  placeholder="Search name, region, or slug"
                  aria-label="Search mountain guides"
                  onChange={(event) => setGuideQuery(event.target.value)}
                />
              </SearchField>
              <GuideFilterRow>
                <span>
                  {filteredGuides.length} of {guides.length} guides
                </span>
                <select
                  value={guideVisibility}
                  aria-label="Filter guides by publishing status"
                  onChange={(event) => setGuideVisibility(event.target.value)}
                >
                  <option value="all">All guides</option>
                  <option value="published">Published</option>
                  <option value="draft">Drafts</option>
                </select>
              </GuideFilterRow>
            </GuideTools>
            <GuideStatus>
              {guidesStatus.type === 'loading' && <Message>Loading guides...</Message>}
              {guidesStatus.type === 'error' && <Message $error>{guidesStatus.message}</Message>}
            </GuideStatus>
            <GuideList>
              {filteredGuides.map((guide) => (
                <GuideButton
                  key={`${guide.mountain.id}-${guide.trail?.id ?? 'mountain'}`}
                  type="button"
                  $active={guide.mountain.id === selectedMountainId}
                  aria-pressed={guide.mountain.id === selectedMountainId}
                  disabled={status.type === 'loading'}
                  onClick={() => startEdit(guide)}
                >
                  <strong>{guide.mountain.name}</strong>
                  <span>
                    {guide.mountain.region}
                    {guide.trail ? ` · ${guide.trail.estimatedDuration}` : ''}
                  </span>
                  <GuideMeta>
                    <StatusPill $published={guide.mountain.published}>
                      {guide.mountain.published ? (
                        <Eye size={13} aria-hidden="true" />
                      ) : (
                        <EyeOff size={13} aria-hidden="true" />
                      )}
                      {guide.mountain.published ? 'Published' : 'Draft'}
                    </StatusPill>
                    <TranslationPill $complete>English ✓</TranslationPill>
                    <TranslationPill $complete={isNorwegianTranslationComplete(guide)}>
                      {isNorwegianTranslationComplete(guide)
                        ? 'Norsk ✓'
                        : hasNorwegianTranslation(guide)
                          ? 'Norsk in progress'
                          : 'Norsk missing'}
                    </TranslationPill>
                    <span>{guide.mountain.checkInPoints ?? 10} pts</span>
                  </GuideMeta>
                </GuideButton>
              ))}
              {guidesStatus.type !== 'loading' && filteredGuides.length === 0 && (
                <EmptyState>
                  {guides.length === 0
                    ? 'No guides yet. Create the first mountain guide.'
                    : 'No guides match this search and filter.'}
                </EmptyState>
              )}
            </GuideList>
          </GuidePanel>

          <EditorPanel ref={editorRef}>
            <EditorHeader>
              <div>
                <h2>
                  {mode === 'edit' ? (
                    <Save size={18} aria-hidden="true" />
                  ) : (
                    <ShieldCheck size={18} aria-hidden="true" />
                  )}
                  {mode === 'edit' ? 'Edit Mountain Guide' : 'Create Mountain Guide'}
                </h2>
                <small>
                  {mode === 'edit'
                    ? `Editing ${form.name}. Changes are saved only when you click Update guide.`
                    : 'Fill in the mountain details, trail information, and media below.'}
                </small>
              </div>
              {mode === 'edit' && (
                <SecondaryButton
                  as={Link}
                  to={getGuidePath(previewSlug)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Eye size={16} aria-hidden="true" /> Preview
                </SecondaryButton>
              )}
            </EditorHeader>
            <SectionNav aria-label="Guide editor sections">
              <a href="#admin-mountain">Mountain</a>
              <a href="#admin-trail">Trail</a>
              <a href="#admin-planning">Planning notes</a>
              <a href="#admin-norwegian">Norwegian</a>
              <a href="#admin-gallery">Gallery</a>
            </SectionNav>
            {status.message && (
              <EditorStatus>
                <Message
                  $error={status.type === 'error'}
                  role={status.type === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                >
                  {status.message}
                </Message>
              </EditorStatus>
            )}
            <Form id="admin-guide-form" onSubmit={handleSubmit}>
              <TranslationStatus role="status">
                <strong>Editorial languages</strong>
                <span>English: source content</span>
                <span>
                  Norsk:{' '}
                  {hasNorwegianFormContent(form)
                    ? form.nbSummary.trim() &&
                      form.nbDescription.trim() &&
                      form.nbEstimatedDuration.trim() &&
                      linesFromText(form.nbSafetyNotes).length > 0
                      ? 'complete'
                      : 'in progress'
                    : 'missing (English fallback active)'}
                </span>
              </TranslationStatus>
              <Fieldset id="admin-mountain" disabled={status.type === 'loading'}>
                <legend>Mountain</legend>
                <SectionIntro>
                  Set the public identity, summit location, publishing state, and check-in reward.
                </SectionIntro>
                <Grid>
                  <ToggleField>
                    <input
                      checked={form.published}
                      type="checkbox"
                      onChange={(event) => updateField('published', event.target.checked)}
                    />
                    <span>
                      <strong>Published</strong>
                      Public guides appear on the mountains page. Drafts stay visible here only.
                    </span>
                  </ToggleField>
                  <Field>
                    <span>Name</span>
                    <input required value={form.name} onChange={(event) => updateField('name', event.target.value)} />
                  </Field>
                  <Field>
                    <span>Slug</span>
                    <input
                      required
                      maxLength="80"
                      pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                      value={previewSlug}
                      onChange={(event) => updateField('slug', slugify(event.target.value))}
                    />
                    <small>Used in the public URL. Lowercase letters and hyphens only.</small>
                  </Field>
                  <Field>
                    <span>Region</span>
                    <input required value={form.region} onChange={(event) => updateField('region', event.target.value)} />
                  </Field>
                  <Field>
                    <span>Difficulty</span>
                    <select value={form.difficulty} onChange={(event) => updateField('difficulty', event.target.value)}>
                      <option value="easy">Easy</option>
                      <option value="moderate">Moderate</option>
                      <option value="hard">Hard</option>
                      <option value="expert">Expert</option>
                    </select>
                  </Field>
                  <Field>
                    <span>Height meters</span>
                    <input
                      required
                      type="number"
                      min="0"
                      value={form.heightMeters}
                      onChange={(event) => updateField('heightMeters', event.target.value)}
                    />
                  </Field>
                  <Field as="div">
                    <span id="check-in-radius-label">Check-in radius meters</span>
                    <RadiusControls>
                      <input
                        required
                        aria-labelledby="check-in-radius-label"
                        type="number"
                        min={MIN_CHECK_IN_RADIUS_METERS}
                        max={MAX_CHECK_IN_RADIUS_METERS}
                        value={form.checkInRadiusMeters}
                        onChange={(event) => updateField('checkInRadiusMeters', event.target.value)}
                      />
                      <input
                        aria-label="Adjust check-in radius"
                        type="range"
                        min={MIN_CHECK_IN_RADIUS_METERS}
                        max={MAX_CHECK_IN_RADIUS_METERS}
                        step="5"
                        value={form.checkInRadiusMeters || '200'}
                        onChange={(event) => updateField('checkInRadiusMeters', event.target.value)}
                      />
                    </RadiusControls>
                    <small>How close someone must be to the summit to check in.</small>
                  </Field>
                  <Field>
                    <span>Points per check-in</span>
                    <input
                      required
                      type="number"
                      min="1"
                      max="1000"
                      step="1"
                      value={form.checkInPoints}
                      onChange={(event) => updateField('checkInPoints', event.target.value)}
                    />
                    <small>The reward added to the user&apos;s profile after a valid check-in.</small>
                  </Field>
                  <Field>
                    <span>Fallback weather location</span>
                    <select
                      value={form.weatherLocationId}
                      onChange={(event) => updateField('weatherLocationId', event.target.value)}
                    >
                      <option value="west-lofoten">Reine, Moskenesøya</option>
                      <option value="central-lofoten">Haukland, Vestvågøya</option>
                      <option value="east-lofoten">Svolvær, Austvågøya</option>
                    </select>
                    <small>Used only when route finish-point coordinates are unavailable.</small>
                  </Field>
                  <SummitCoordinatePicker
                    key={`${mode}-${selectedMountainId || 'new'}`}
                    disabled={status.type === 'loading'}
                    latitude={form.summitLat}
                    longitude={form.summitLng}
                    radiusMeters={form.checkInRadiusMeters}
                    onChange={({ lat, lng }) =>
                      setForm((current) => ({ ...current, summitLat: lat, summitLng: lng }))
                    }
                  />
                  <FullField>
                    <span>Summary</span>
                    <input required value={form.summary} onChange={(event) => updateField('summary', event.target.value)} />
                  </FullField>
                  <FullField>
                    <span>Description</span>
                    <textarea
                      required
                      value={form.description}
                      onChange={(event) => updateField('description', event.target.value)}
                    />
                  </FullField>
                </Grid>
              </Fieldset>

              <Fieldset id="admin-trail" disabled={status.type === 'loading'}>
                <legend>Trail</legend>
                <SectionIntro>
                  Add the route facts and an optional GPX file. Without GPX data, the public map uses the summit
                  coordinates.
                </SectionIntro>
                <Grid>
                  <Field>
                    <span>Length km</span>
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.1"
                      value={form.lengthKm}
                      onChange={(event) => updateField('lengthKm', event.target.value)}
                    />
                  </Field>
                  <Field>
                    <span>Elevation gain meters</span>
                    <input
                      required
                      type="number"
                      min="0"
                      value={form.elevationGainMeters}
                      onChange={(event) => updateField('elevationGainMeters', event.target.value)}
                    />
                  </Field>
                  <Field>
                    <span>Estimated duration</span>
                    <input
                      required
                      placeholder="2-3 hours round trip"
                      value={form.estimatedDuration}
                      onChange={(event) => updateField('estimatedDuration', event.target.value)}
                    />
                  </Field>
                  <FullField>
                    <span>Route note</span>
                    <input value={form.routeNote} onChange={(event) => updateField('routeNote', event.target.value)} />
                  </FullField>
                  <FullField>
                    <span>GPX route file</span>
                    <input
                      ref={gpxInputRef}
                      accept=".gpx,application/gpx+xml,application/xml,text/xml"
                      type="file"
                      onChange={(event) => handleGpxChange(event.target.files?.[0] ?? null)}
                    />
                    <small>Uploading a new GPX replaces the saved route when you update the guide.</small>
                  </FullField>
                  {mode === 'edit' &&
                    (selectedGuide?.trail?.routeGeojson || selectedGuide?.trail?.gpxStoragePath) && (
                      <SavedAsset>
                        <div>
                          <strong>{selectedGuide.trail.gpxStoragePath ? 'Saved GPX route' : 'Saved route data'}</strong>
                          <span>
                            {selectedGuide.trail.gpxStoragePath
                              ? getStorageFileName(selectedGuide.trail.gpxStoragePath)
                              : 'Route coordinates saved without an attached GPX file'}
                            {getRoutePointCount(selectedGuide.trail.routeGeojson)
                              ? ` · ${getRoutePointCount(selectedGuide.trail.routeGeojson)} route points`
                              : ''}
                          </span>
                          <span>
                            {gpxFile
                              ? 'A new GPX is selected and will replace this saved route when you update the guide.'
                              : 'This route is used for the public map.'}
                          </span>
                        </div>
                        <DangerButton
                          disabled={status.type === 'loading'}
                          type="button"
                          onClick={handleDeleteSavedGpx}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                          {selectedGuide.trail.gpxStoragePath ? 'Remove GPX' : 'Remove route'}
                        </DangerButton>
                      </SavedAsset>
                    )}
                  {gpxStatus.message && (
                    <UploadNote as="div">
                      <Message $error={gpxStatus.type === 'error'}>{gpxStatus.message}</Message>
                    </UploadNote>
                  )}
                  {gpxFile && (
                    <UploadControls>
                      <SecondaryButton
                        type="button"
                        onClick={() => {
                          setGpxFile(null);
                          setRouteGeojson(null);
                          setGpxStatus(getSavedGpxStatus(selectedGuide));
                          if (gpxInputRef.current) {
                            gpxInputRef.current.value = '';
                          }
                        }}
                      >
                        <FileUp size={16} aria-hidden="true" /> Clear selected GPX
                      </SecondaryButton>
                    </UploadControls>
                  )}
                </Grid>
              </Fieldset>

              <AdminPlanningFields form={form} status={status} updateField={updateField} />

              <Fieldset id="admin-norwegian" disabled={status.type === 'loading'}>
                <legend>Norwegian Editorial Content</legend>
                <SectionIntro>
                  Norwegian root pages use these fields. Empty fields safely fall back to the English source content.
                  Names, route facts, coordinates, GPX data, and difficulty remain shared between languages.
                </SectionIntro>
                <Grid>
                  <FullField>
                    <span>Summary (Norsk)</span>
                    <SmallTextarea
                      value={form.nbSummary}
                      onChange={(event) => updateField('nbSummary', event.target.value)}
                    />
                  </FullField>
                  <FullField>
                    <span>Description (Norsk)</span>
                    <textarea
                      value={form.nbDescription}
                      onChange={(event) => updateField('nbDescription', event.target.value)}
                    />
                  </FullField>
                  <Field>
                    <span>Estimated duration (Norsk)</span>
                    <input
                      placeholder="For example: 2–3 timer tur-retur"
                      value={form.nbEstimatedDuration}
                      onChange={(event) => updateField('nbEstimatedDuration', event.target.value)}
                    />
                  </Field>
                  <Field>
                    <span>Route note (Norsk)</span>
                    <SmallTextarea
                      value={form.nbRouteNote}
                      onChange={(event) => updateField('nbRouteNote', event.target.value)}
                    />
                  </Field>
                  <Field>
                    <span>Parking (Norsk)</span>
                    <SmallTextarea
                      value={form.nbParking}
                      onChange={(event) => updateField('nbParking', event.target.value)}
                    />
                  </Field>
                  <Field>
                    <span>Trailhead (Norsk)</span>
                    <SmallTextarea
                      value={form.nbTrailhead}
                      onChange={(event) => updateField('nbTrailhead', event.target.value)}
                    />
                  </Field>
                  <Field>
                    <span>Best season (Norsk)</span>
                    <SmallTextarea
                      value={form.nbBestSeason}
                      onChange={(event) => updateField('nbBestSeason', event.target.value)}
                    />
                  </Field>
                  <Field>
                    <span>Suitable for (Norsk)</span>
                    <SmallTextarea
                      value={form.nbSuitableFor}
                      onChange={(event) => updateField('nbSuitableFor', event.target.value)}
                    />
                  </Field>
                  <Field>
                    <span>Gear notes (Norsk)</span>
                    <SmallTextarea
                      value={form.nbGearNotes}
                      onChange={(event) => updateField('nbGearNotes', event.target.value)}
                    />
                  </Field>
                  <Field>
                    <span>Access (Norsk)</span>
                    <SmallTextarea
                      value={form.nbAccess}
                      onChange={(event) => updateField('nbAccess', event.target.value)}
                    />
                  </Field>
                  <FullField>
                    <span>Before you go checklist (Norsk)</span>
                    <SmallTextarea
                      placeholder="Ett punkt per linje"
                      value={form.nbBeforeYouGo}
                      onChange={(event) => updateField('nbBeforeYouGo', event.target.value)}
                    />
                  </FullField>
                  <FullField>
                    <span>Safety notes (Norsk)</span>
                    <SmallTextarea
                      placeholder="Ett sikkerhetsråd per linje"
                      value={form.nbSafetyNotes}
                      onChange={(event) => updateField('nbSafetyNotes', event.target.value)}
                    />
                  </FullField>
                  <Field>
                    <span>SEO title (Norsk)</span>
                    <input
                      maxLength="70"
                      value={form.nbSeoTitle}
                      onChange={(event) => updateField('nbSeoTitle', event.target.value)}
                    />
                  </Field>
                  <FullField>
                    <span>SEO description (Norsk)</span>
                    <SmallTextarea
                      maxLength="180"
                      value={form.nbSeoDescription}
                      onChange={(event) => updateField('nbSeoDescription', event.target.value)}
                    />
                  </FullField>
                </Grid>
              </Fieldset>

              <Fieldset id="admin-gallery" disabled={status.type === 'loading'}>
                <legend>Gallery</legend>
                <SectionIntro>
                  Manage existing photo details or select new images to upload with the guide.
                </SectionIntro>
                <Grid>
                  {mode === 'edit' && form.heroImagePath && !currentHeroGalleryImage && (
                    <HeroPreview>
                      <HeroPreviewImage src={form.heroImagePath} alt={`${form.name || 'Mountain'} hero image`} />
                      <div>
                        <strong>Current hero image</strong>
                        <span>{getStorageFileName(form.heroImagePath) || form.heroImagePath}</span>
                        <span>
                          This image is not saved as a gallery photo. Choose a saved or newly selected gallery image
                          below, then update the guide to replace it.
                        </span>
                      </div>
                    </HeroPreview>
                  )}
                  {mode === 'create' && galleryImages.length === 0 && (
                    <UploadNote>Upload at least one gallery photo. The selected photo becomes the hero image.</UploadNote>
                  )}
                  {mode === 'edit' && existingGalleryImages.length > 0 && (
                    <GalleryManager>
                      <UploadNote>
                        {existingGalleryImages.length} saved image
                        {existingGalleryImages.length === 1 ? '' : 's'}. Choose one as the hero, edit details, reorder,
                        or delete below.
                      </UploadNote>
                      {existingGalleryImages.map((image, index) => {
                        const isHeroImage = selectedNewHeroIndex === null && imageMatchesPath(image, form.heroImagePath);

                        return (
                          <GalleryItem key={image.id}>
                            <GalleryThumb src={image.src} alt={image.alt || 'Trail gallery image'} />
                            <GalleryFields>
                              <Grid>
                                <Field>
                                  <span>Alt text</span>
                                  <input
                                    maxLength="500"
                                    value={image.alt}
                                    onChange={(event) =>
                                      updateExistingGalleryImage(image.id, 'alt', event.target.value)
                                    }
                                  />
                                </Field>
                                <Field>
                                  <span>Alt text (Norsk)</span>
                                  <input
                                    maxLength="500"
                                    value={image.nbAlt}
                                    onChange={(event) =>
                                      updateExistingGalleryImage(image.id, 'nbAlt', event.target.value)
                                    }
                                  />
                                </Field>
                                <Field>
                                  <span>Source</span>
                                  <input
                                    maxLength="500"
                                    value={image.source}
                                    onChange={(event) =>
                                      updateExistingGalleryImage(image.id, 'source', event.target.value)
                                    }
                                  />
                                </Field>
                                <Field>
                                  <span>License</span>
                                  <input
                                    maxLength="200"
                                    value={image.license}
                                    onChange={(event) =>
                                      updateExistingGalleryImage(image.id, 'license', event.target.value)
                                    }
                                  />
                                </Field>
                                <Field>
                                  <span>Credit URL</span>
                                  <input
                                    type="url"
                                    maxLength="1000"
                                    value={image.creditUrl}
                                    onChange={(event) =>
                                      updateExistingGalleryImage(image.id, 'creditUrl', event.target.value)
                                    }
                                  />
                                </Field>
                              </Grid>
                              <GalleryActions>
                                <HeroChoice $active={isHeroImage}>
                                  <input
                                    checked={isHeroImage}
                                    name="hero-image"
                                    type="radio"
                                    onChange={() => handleSelectExistingHeroImage(image)}
                                  />
                                  {isHeroImage ? 'Hero image' : 'Use as hero'}
                                </HeroChoice>
                                <IconButton
                                  disabled={index === 0 || status.type === 'loading'}
                                  type="button"
                                  onClick={() => moveExistingGalleryImage(index, -1)}
                                >
                                  <ArrowUp size={16} aria-hidden="true" /> Up
                                </IconButton>
                                <IconButton
                                  disabled={index === existingGalleryImages.length - 1 || status.type === 'loading'}
                                  type="button"
                                  onClick={() => moveExistingGalleryImage(index, 1)}
                                >
                                  <ArrowDown size={16} aria-hidden="true" /> Down
                                </IconButton>
                                <DangerButton
                                  disabled={status.type === 'loading'}
                                  type="button"
                                  onClick={() => handleDeleteGalleryImage(image)}
                                >
                                  <Trash2 size={16} aria-hidden="true" /> Delete
                                </DangerButton>
                              </GalleryActions>
                            </GalleryFields>
                          </GalleryItem>
                        );
                      })}
                      <ButtonRow>
                        <SecondaryButton
                          disabled={status.type === 'loading'}
                          type="button"
                          onClick={handleSaveGalleryChanges}
                        >
                          <Save size={16} aria-hidden="true" /> Save image details and order
                        </SecondaryButton>
                      </ButtonRow>
                    </GalleryManager>
                  )}
                  <FullField>
                    <span>Add gallery images</span>
                    <input
                      ref={galleryImagesInputRef}
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      type="file"
                      onChange={(event) => handleGalleryImagesChange(event.target.files)}
                    />
                  </FullField>
                  <UploadNote>{galleryUploadSummary}</UploadNote>
                  {galleryImagePreviews.length > 0 && (
                    <GalleryManager>
                      <UploadNote>Selected images. Choose which one should be the hero when the guide is saved.</UploadNote>
                      {galleryImagePreviews.map((preview) => {
                        const isHeroImage = selectedNewHeroIndex === preview.index;

                        return (
                          <GalleryItem key={`${preview.name}-${preview.index}`}>
                            <GalleryThumb src={preview.src} alt="" />
                            <GalleryFields>
                              <GalleryFileName>{preview.name}</GalleryFileName>
                              <GalleryActions>
                                <HeroChoice $active={isHeroImage}>
                                  <input
                                    checked={isHeroImage}
                                    name="hero-image"
                                    type="radio"
                                    onChange={() => handleSelectNewHeroImage(preview.index)}
                                  />
                                  {isHeroImage ? 'Hero image' : 'Use as hero'}
                                </HeroChoice>
                              </GalleryActions>
                            </GalleryFields>
                          </GalleryItem>
                        );
                      })}
                    </GalleryManager>
                  )}
                  {galleryImages.length > 0 && (
                    <UploadControls>
                      <SecondaryButton
                        type="button"
                        onClick={() => {
                          setGalleryImages([]);
                          setGalleryMeta(initialGalleryMeta);
                          setHeroNewImageIndex(null);
                          if (galleryImagesInputRef.current) {
                            galleryImagesInputRef.current.value = '';
                          }
                        }}
                      >
                        <Camera size={16} aria-hidden="true" /> Clear selected images
                      </SecondaryButton>
                    </UploadControls>
                  )}
                  {galleryImages.length > 0 && (
                    <>
                      <Field>
                        <span>Image alt text</span>
                        <input
                          maxLength="500"
                          value={galleryMeta.alt}
                          onChange={(event) => updateGalleryMeta('alt', event.target.value)}
                        />
                        <small>Applied to all newly selected images. You can refine each one after upload.</small>
                      </Field>
                      <Field>
                        <span>Image alt text (Norsk)</span>
                        <input
                          maxLength="500"
                          value={galleryMeta.nbAlt}
                          onChange={(event) => updateGalleryMeta('nbAlt', event.target.value)}
                        />
                        <small>Applied to all newly selected images on Norwegian pages.</small>
                      </Field>
                      <Field>
                        <span>Source</span>
                        <input
                          maxLength="500"
                          placeholder="Your name, photographer, or Unsplash"
                          value={galleryMeta.source}
                          onChange={(event) => updateGalleryMeta('source', event.target.value)}
                        />
                      </Field>
                      <Field>
                        <span>License</span>
                        <input
                          maxLength="200"
                          placeholder="Own photo, used with permission, Unsplash"
                          value={galleryMeta.license}
                          onChange={(event) => updateGalleryMeta('license', event.target.value)}
                        />
                      </Field>
                      <Field>
                        <span>Credit URL</span>
                        <input
                          type="url"
                          maxLength="1000"
                          value={galleryMeta.creditUrl}
                          onChange={(event) => updateGalleryMeta('creditUrl', event.target.value)}
                        />
                      </Field>
                    </>
                  )}
                </Grid>
              </Fieldset>

              {mode === 'edit' && (
                <DangerZone>
                  <div>
                    <strong>Delete this guide</strong>
                    <span>
                      This also removes connected gallery records, comments, and check-ins. Use draft mode when you
                      only want to hide it.
                    </span>
                  </div>
                  <DangerButton type="button" disabled={status.type === 'loading'} onClick={handleDeleteGuide}>
                    <Trash2 size={18} aria-hidden="true" /> Delete guide
                  </DangerButton>
                </DangerZone>
              )}

              <SaveBar>
                <SaveSummary
                  $dirty={hasUnsavedChanges}
                  $error={status.type === 'error'}
                  role="status"
                  aria-live="polite"
                >
                  {saveSummary}
                </SaveSummary>
                <ButtonRow>
                  <SecondaryButton
                    type="button"
                    disabled={!hasUnsavedChanges || status.type === 'loading'}
                    onClick={discardChanges}
                  >
                    <Undo2 size={17} aria-hidden="true" /> Discard
                  </SecondaryButton>
                  {mode === 'edit' && (
                    <SecondaryButton type="button" disabled={status.type === 'loading'} onClick={startCreate}>
                      <Plus size={17} aria-hidden="true" /> New guide
                    </SecondaryButton>
                  )}
                  <Button
                    type="submit"
                    disabled={status.type === 'loading' || (mode === 'edit' && !hasUnsavedChanges)}
                  >
                    {gpxFile ? (
                      <FileUp size={18} aria-hidden="true" />
                    ) : galleryImages.length > 0 ? (
                      <ImagePlus size={18} aria-hidden="true" />
                    ) : (
                      <Save size={18} aria-hidden="true" />
                    )}
                    {status.type === 'loading'
                      ? 'Saving…'
                      : mode === 'edit'
                        ? 'Update guide'
                        : 'Create guide'}
                  </Button>
                </ButtonRow>
              </SaveBar>
            </Form>
          </EditorPanel>
        </AdminLayout>
      )}

      {isConfigured && !authIsLoading && user && !isCheckingAdmin && isAdmin && workspaceView === 'moderation' && (
        <ModerationPanel>
          <AdminModerationPanel />
        </ModerationPanel>
      )}
    </Page>
  );
}

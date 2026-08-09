import { Mountain, Search, Send } from 'lucide-react';
import { useMemo, useState } from 'react';
import styled from 'styled-components';
import { COMMUNITY_CATEGORIES, COMMUNITY_LIMITS } from '../../../lib/communityForum.js';
import { theme } from '../../../styles/theme.js';
import { Button, Field, StatusMessage } from './CommunityUi.js';

const Form = styled.form`
  display: grid;
  gap: 20px;
`;

const TwoColumns = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);

  @media (max-width: 720px) {
    grid-template-columns: 1fr;
  }
`;

const SearchWrap = styled.div`
  position: relative;

  svg {
    color: ${theme.colors.muted};
    left: 12px;
    pointer-events: none;
    position: absolute;
    top: 14px;
  }

  input {
    padding-left: 38px;
  }
`;

const PublicNote = styled.p`
  align-items: start;
  background: #edf3f6;
  border-left: 3px solid ${theme.colors.fjord};
  color: ${theme.colors.ink};
  display: flex;
  gap: 9px;
  line-height: 1.5;
  margin: 0;
  padding: 11px 13px;
`;

function initialForm(values, defaultCategoryId) {
  return {
    categoryId: values?.categoryId ?? defaultCategoryId ?? COMMUNITY_CATEGORIES[0].id,
    title: values?.title ?? '',
    body: values?.body ?? '',
    mountainId: values?.mountainId ?? '',
  };
}

export function CommunityComposer({
  categories = COMMUNITY_CATEGORIES,
  defaultCategoryId,
  hikes = [],
  initialValues,
  onSubmit,
  status = { type: 'idle', message: '' },
  submitLabel = 'Publish discussion',
}) {
  const [form, setForm] = useState(() => initialForm(initialValues, defaultCategoryId));
  const [hikeSearch, setHikeSearch] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const filteredHikes = useMemo(() => {
    const query = hikeSearch.trim().toLowerCase();
    if (!query) {
      return hikes;
    }
    return hikes.filter((hike) => `${hike.name} ${hike.region ?? ''}`.toLowerCase().includes(query));
  }, [hikeSearch, hikes]);

  const titleError = submitted && (
    form.title.trim().length < COMMUNITY_LIMITS.titleMin || form.title.trim().length > COMMUNITY_LIMITS.titleMax
  );
  const bodyError = submitted && (
    form.body.trim().length < COMMUNITY_LIMITS.discussionMin || form.body.trim().length > COMMUNITY_LIMITS.discussionMax
  );

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitted(true);

    if (
      form.title.trim().length < COMMUNITY_LIMITS.titleMin
      || form.title.trim().length > COMMUNITY_LIMITS.titleMax
      || form.body.trim().length < COMMUNITY_LIMITS.discussionMin
      || form.body.trim().length > COMMUNITY_LIMITS.discussionMax
    ) {
      return;
    }

    await onSubmit(form);
  }

  return (
    <Form onSubmit={handleSubmit} noValidate>
      <PublicNote>
        <Mountain size={19} aria-hidden="true" />
        <span>Your discussion will be visible publicly.</span>
      </PublicNote>

      <TwoColumns>
        <Field>
          <span>Category</span>
          <select value={form.categoryId} onChange={(event) => update('categoryId', event.target.value)}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
          {form.categoryId === 'hikes-conditions' && (
            <small>Add a related hike when your question or experience is route-specific.</small>
          )}
        </Field>

        <Field>
          <span>Related hike (optional)</span>
          <SearchWrap>
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={hikeSearch}
              placeholder="Search existing hikes"
              aria-label="Search hikes for this discussion"
              onChange={(event) => setHikeSearch(event.target.value)}
            />
          </SearchWrap>
          <select value={form.mountainId} onChange={(event) => update('mountainId', event.target.value)}>
            <option value="">No related hike</option>
            {filteredHikes.map((hike) => (
              <option key={hike.id} value={hike.id}>{hike.name}</option>
            ))}
          </select>
        </Field>
      </TwoColumns>

      <Field>
        <span>Title</span>
        <input
          value={form.title}
          maxLength={COMMUNITY_LIMITS.titleMax}
          aria-invalid={titleError}
          aria-describedby={titleError ? 'community-title-error' : 'community-title-help'}
          onChange={(event) => update('title', event.target.value)}
        />
        {titleError ? (
          <small id="community-title-error">Use between {COMMUNITY_LIMITS.titleMin} and {COMMUNITY_LIMITS.titleMax} characters.</small>
        ) : (
          <small id="community-title-help">{form.title.length} of {COMMUNITY_LIMITS.titleMax} characters</small>
        )}
      </Field>

      <Field>
        <span>Discussion</span>
        <textarea
          value={form.body}
          maxLength={COMMUNITY_LIMITS.discussionMax}
          aria-invalid={bodyError}
          aria-describedby={bodyError ? 'community-body-error' : 'community-body-help'}
          onChange={(event) => update('body', event.target.value)}
        />
        {bodyError ? (
          <small id="community-body-error">Use between {COMMUNITY_LIMITS.discussionMin} and {COMMUNITY_LIMITS.discussionMax} characters.</small>
        ) : (
          <small id="community-body-help">{form.body.length} of {COMMUNITY_LIMITS.discussionMax} characters</small>
        )}
      </Field>

      {status.message && (
        <StatusMessage $error={status.type === 'error'} role={status.type === 'error' ? 'alert' : 'status'}>
          {status.message}
        </StatusMessage>
      )}

      <Button type="submit" disabled={status.type === 'loading'}>
        <Send size={17} aria-hidden="true" /> {status.type === 'loading' ? 'Publishing...' : submitLabel}
      </Button>
    </Form>
  );
}


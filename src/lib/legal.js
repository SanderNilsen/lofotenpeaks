export const LEGAL_DOCUMENT_VERSIONS = Object.freeze({
  terms: '2026-12-17',
  privacy: '2026-12-17',
});

export function isCurrentLegalAcceptance(status) {
  return Boolean(
    status &&
      status.acceptedTermsVersion === status.termsVersion &&
      status.acknowledgedPrivacyVersion === status.privacyVersion,
  );
}

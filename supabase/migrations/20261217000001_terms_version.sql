update public.legal_document_versions
set current_version = '2026-12-17', updated_at = now()
where document_type = 'terms'
  and current_version < '2026-12-17';

import { Fieldset, SectionIntro, Grid, Field, FullField, SmallTextarea } from './adminStyles.js';

export function AdminPlanningFields({ form, status, updateField }) {
  return (
    <Fieldset id="admin-planning" disabled={status.type === 'loading'}>
      <legend>Planning Notes</legend>
      <SectionIntro>
        Give hikers the practical details they need before leaving for the trail.
      </SectionIntro>
      <Grid>
        <Field>
          <span>Parking</span>
          <SmallTextarea value={form.parking} onChange={(event) => updateField('parking', event.target.value)} />
        </Field>
        <Field>
          <span>Trailhead</span>
          <SmallTextarea
            value={form.trailhead}
            onChange={(event) => updateField('trailhead', event.target.value)}
          />
        </Field>
        <Field>
          <span>Best season</span>
          <SmallTextarea
            value={form.bestSeason}
            onChange={(event) => updateField('bestSeason', event.target.value)}
          />
        </Field>
        <Field>
          <span>Suitable for</span>
          <SmallTextarea
            value={form.suitableFor}
            onChange={(event) => updateField('suitableFor', event.target.value)}
          />
        </Field>
        <Field>
          <span>Gear notes</span>
          <SmallTextarea
            value={form.gearNotes}
            onChange={(event) => updateField('gearNotes', event.target.value)}
          />
        </Field>
        <Field>
          <span>Access</span>
          <SmallTextarea value={form.access} onChange={(event) => updateField('access', event.target.value)} />
        </Field>
        <Field>
          <span>Route review status</span>
          <select
            value={form.reviewStatus}
            onChange={(event) => updateField('reviewStatus', event.target.value)}
          >
            <option value="unreviewed">Not reviewed</option>
            <option value="reviewed">Reviewed</option>
            <option value="needs_review">Needs review</option>
          </select>
        </Field>
        <Field>
          <span>Last reviewed</span>
          <input
            type="date"
            required={form.reviewStatus === 'reviewed'}
            value={form.lastReviewedAt}
            onChange={(event) => updateField('lastReviewedAt', event.target.value)}
          />
        </Field>
        <Field>
          <span>Reviewed by</span>
          <input
            maxLength="120"
            placeholder="For example: Lofoten Peaks"
            value={form.reviewedBy}
            onChange={(event) => updateField('reviewedBy', event.target.value)}
          />
          <small>Internal provenance for the content review record.</small>
        </Field>
        <Field>
          <span>Next review due</span>
          <input
            type="date"
            value={form.nextReviewDue}
            onChange={(event) => updateField('nextReviewDue', event.target.value)}
          />
        </Field>
        <FullField>
          <span>Before you go checklist</span>
          <SmallTextarea
            placeholder="One checklist item per line"
            value={form.beforeYouGo}
            onChange={(event) => updateField('beforeYouGo', event.target.value)}
          />
        </FullField>
        <FullField>
          <span>Safety notes</span>
          <SmallTextarea
            required
            placeholder="One safety note per line"
            value={form.safetyNotes}
            onChange={(event) => updateField('safetyNotes', event.target.value)}
          />
        </FullField>
      </Grid>
    </Fieldset>
  );
}

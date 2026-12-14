import { Button } from '../../components/Button/Button'
import { Icon } from '../../components/Icon/Icon'
import { Grid } from '../../components/Layout/Blocks'
import { Section } from '../../components/Layout/Section'
import { Tag } from '../../components/Tag/Tag'
import { useI18n } from '../../i18n/useI18n'
import type { FieldProblem } from '../../lib/courseForm'
import type { CourseForm } from '../../services/types/training-admin'
import { ActiveSwitch, FieldBlock, FieldLabel, FieldNote, FieldProblemText, SelectInput, TextAreaInput, TextInput, UnitInput } from './CourseFormFields'
import type { CourseFormState } from './useCourseFormState'
import styles from './CourseForm.module.css'

interface SectionProps {
  form: CourseForm
  state: CourseFormState
}

const CURRENCY = 'EUR'

function invalid(state: CourseFormState, ...fields: FieldProblem[]): boolean {
  return state.showProblems && fields.some((field) => state.problems.includes(field))
}

function DuplicateWarning({ state }: { state: CourseFormState }) {
  const { t } = useI18n()
  if (state.duplicates.length === 0) return null
  return (
    <div className={styles.duplicates}>
      <div className={styles.duplicatesHead}>
        <span className={styles.duplicatesTitle}>
          <Icon name="bang" />
          {t('This may already be in the catalogue')}
        </span>
        <Tag tone="ai">{t('Suggested by AI')}</Tag>
      </div>
      <ul className={styles.duplicateList}>
        {state.duplicates.map((match) => (
          <li key={match.id} className={styles.duplicate}>
            <span className={styles.duplicateName}>{match.title}</span>
            <span className={styles.duplicateMeta}>{`${match.id} · ${match.provider} · ${t(match.kind)}`}</span>
          </li>
        ))}
      </ul>
      <div>
        <Button kind="out" size="sm" onClick={state.dismissDuplicates}>
          {t('It is a different course')}
        </Button>
      </div>
    </div>
  )
}

function OptionList({ options, empty, emptyLast }: { options: readonly string[]; empty: string; emptyLast: boolean }) {
  return (
    <>
      {!emptyLast && <option value="">{empty}</option>}
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
      {emptyLast && <option value="">{empty}</option>}
    </>
  )
}

export function CourseSection({ form, state }: SectionProps) {
  const { t } = useI18n()
  const { values, setField } = state
  const edit = form.mode === 'edit'
  return (
    <Section title={t('Course')}>
      <div className={styles.stack}>
        <FieldBlock>
          <FieldLabel htmlFor="f_title" text={t('Title')} hint={t('· required')} />
          <TextInput id="f_title" value={values.title} placeholder={t('Title as the provider shows it')} aria-invalid={invalid(state, 'title', 'titleLong')} onChange={(event) => setField('title', event.target.value)} />
          <FieldProblemText show={invalid(state, 'title')}>{t('Enter a title.')}</FieldProblemText>
          <FieldProblemText show={invalid(state, 'titleLong')}>{t('Use at most 300 characters.')}</FieldProblemText>
          <DuplicateWarning state={state} />
        </FieldBlock>
        <Grid min={300} gap={20}>
          <FieldBlock>
            <FieldLabel htmlFor="f_prov" text={t('Provider')} hint={t('· required when active')} />
            <SelectInput id="f_prov" value={values.provider} onChange={(event) => setField('provider', event.target.value)}>
              <OptionList options={form.providers} empty={edit ? t('No provider') : t('Choose a provider')} emptyLast={edit} />
            </SelectInput>
            <FieldProblemText show={invalid(state, 'prov')}>{t('An active course needs a provider.')}</FieldProblemText>
          </FieldBlock>
          <FieldBlock>
            <FieldLabel htmlFor="f_pcid" text={t('Provider content ID')} />
            <TextInput id="f_pcid" value={values.providerContentId} placeholder={t('For example FOR-8020')} aria-invalid={invalid(state, 'contentIdLong')} onChange={(event) => setField('providerContentId', event.target.value)} />
            <FieldNote>{t('Links activity in the provider files to this course.')}</FieldNote>
            <FieldProblemText show={invalid(state, 'contentIdLong')}>{t('Use at most 200 characters.')}</FieldProblemText>
          </FieldBlock>
        </Grid>
        <Grid min={300} gap={20}>
          <FieldBlock>
            <FieldLabel htmlFor="f_cat" text={t('Category')} />
            <SelectInput id="f_cat" value={values.category} onChange={(event) => setField('category', event.target.value)}>
              <OptionList options={form.categories} empty={edit ? t('No category') : t('Choose a category')} emptyLast={edit} />
            </SelectInput>
          </FieldBlock>
          <div />
        </Grid>
      </div>
    </Section>
  )
}

function DurationField({ state }: { state: CourseFormState }) {
  const { t } = useI18n()
  const { values, setField } = state
  const flagged = invalid(state, 'durNum', 'durZero')
  return (
    <FieldBlock>
      <div id="dur_l" className={styles.label}>
        {t('Duration')}
      </div>
      <div role="group" aria-labelledby="dur_l" className={styles.group}>
        <UnitInput unit={t('h')} hiddenUnit>
          <TextInput id="f_dh" className={styles.hours} inputMode="numeric" aria-label={t('Hours')} aria-invalid={flagged} value={values.durationHours} onChange={(event) => setField('durationHours', event.target.value)} />
        </UnitInput>
        <UnitInput unit={t('min')} hiddenUnit>
          <TextInput id="f_dm" className={styles.hours} inputMode="numeric" aria-label={t('Minutes')} aria-invalid={flagged} value={values.durationMinutes} onChange={(event) => setField('durationMinutes', event.target.value)} />
        </UnitInput>
      </div>
      <FieldNote>{t('Leave both empty if unknown. It shows as missing, never 0.')}</FieldNote>
      {state.durationHint && <FieldNote>{state.durationHint}</FieldNote>}
      <FieldProblemText show={invalid(state, 'durNum')}>{t('Use whole hours and minutes, minutes below 60.')}</FieldProblemText>
      <FieldProblemText show={invalid(state, 'durZero')}>{t('Leave it empty if unknown. Duration is never 0.')}</FieldProblemText>
    </FieldBlock>
  )
}

export function DurationSection({ state }: { state: CourseFormState }) {
  const { t } = useI18n()
  const { values, setField } = state
  return (
    <Section title={t('Duration, cost and link')}>
      <div className={styles.stack}>
        <Grid min={300} gap={20}>
          <DurationField state={state} />
          <FieldBlock>
            <FieldLabel htmlFor="f_cost" text={t('Cost')} />
            <UnitInput unit={CURRENCY}>
              <TextInput id="f_cost" className={styles.cost} inputMode="decimal" placeholder={t('0')} aria-invalid={invalid(state, 'cost')} value={values.cost} onChange={(event) => setField('cost', event.target.value)} />
            </UnitInput>
            <FieldNote>{t('0 if it is free. Paid requests also go to Finance.')}</FieldNote>
            <FieldProblemText show={invalid(state, 'cost')}>{t('Enter the cost in EUR, 0 if it is free.')}</FieldProblemText>
          </FieldBlock>
        </Grid>
        <FieldBlock>
          <FieldLabel htmlFor="f_url" text={t('URL')} hint={t('· required when active')} />
          <TextInput id="f_url" type="url" placeholder={t('https://')} aria-invalid={invalid(state, 'url', 'urlFmt', 'urlLong')} value={values.url} onChange={(event) => setField('url', event.target.value)} />
          <FieldNote>{t('Copy it from the provider. AI never fills in a URL.')}</FieldNote>
          <FieldProblemText show={invalid(state, 'url')}>{t('An active course needs a URL.')}</FieldProblemText>
          <FieldProblemText show={invalid(state, 'urlFmt')}>{t('Enter a full URL that starts with https://.')}</FieldProblemText>
          <FieldProblemText show={invalid(state, 'urlLong')}>{t('Use at most 2000 characters.')}</FieldProblemText>
        </FieldBlock>
      </div>
    </Section>
  )
}

export function DescriptionSection({ state }: { state: CourseFormState }) {
  const { t } = useI18n()
  const tag = state.descriptionTag
  const tags = tag && <Tag tone="ai">{tag === 'generated' ? t('Generated, to review') : t('Suggested by AI, to review')}</Tag>
  return (
    <Section title={t('Description')} actions={tags}>
      <FieldBlock>
        <FieldLabel htmlFor="f_desc" text={t('Description')} hidden />
        <TextAreaInput id="f_desc" rows={4} value={state.values.description} onChange={(event) => state.setField('description', event.target.value)} />
        <div className={styles.suggest}>
          <Button kind="out" size="sm" busy={state.suggesting} onClick={state.suggest}>
            <Icon name="rocky" size={16} strokeWidth={1.5} />
            {t('Suggest with AI')}
          </Button>
          <FieldNote>{t('Uses only the fields above. It never invents a URL or content.')}</FieldNote>
        </div>
        <FieldProblemText show={state.titleNeeded}>{t('Enter a title first.')}</FieldProblemText>
      </FieldBlock>
    </Section>
  )
}

export function AvailabilitySection({ form, state }: SectionProps) {
  const { t, fmt } = useI18n()
  const { pifor } = form
  const goesOff = form.mode === 'edit' && !state.values.active && pifor !== null
  return (
    <Section title={t('Availability')}>
      <FieldBlock>
        <ActiveSwitch on={state.values.active} label={t('Active')} onToggle={state.toggleActive} />
        <FieldNote>{t('Active courses can be found, enrolled in and assigned. They need a provider and a URL.')}</FieldNote>
        {goesOff && pifor && (
          <div className={styles.soft}>
            <div className={styles.softTitle}>{t('Saving makes it inactive')}</div>
            <ul className={styles.bullets}>
              <li>{t('No new enrolments or assignments, including PIFOR {0} for people who join a training group.', pifor.code)}</li>
              <li>{t('The {0} existing obligations stay in force with their target dates and can still be completed.', fmt.integer(pifor.obligations))}</li>
            </ul>
          </div>
        )}
      </FieldBlock>
    </Section>
  )
}

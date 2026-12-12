import { paths } from '../../app/paths'
import { Button, ButtonLink } from '../../components/Button/Button'
import { Icon } from '../../components/Icon/Icon'
import { Facts } from '../../components/Layout/Blocks'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useI18n } from '../../i18n/useI18n'
import type { CourseForm } from '../../services/types/training-admin'
import type { CourseFormState } from './useCourseFormState'
import styles from './CourseForm.module.css'

interface ResultProps {
  form: CourseForm
  state: CourseFormState
}

function DoneHead({ children }: { children: string }) {
  return (
    <div role="status" className={styles.doneHead}>
      <Icon name="check" size={22} strokeWidth={1.7} />
      {children}
    </div>
  )
}

function CoverFailure({ state }: { state: CourseFormState }) {
  const { t } = useI18n()
  if (!state.coverFailed) return null
  return (
    <p role="alert" className={styles.note}>
      {t('The course was saved, but its cover was not. Edit the course to add it again.')}
    </p>
  )
}

function AddedResult({ form, state }: ResultProps) {
  const { t, fmt } = useI18n()
  const { values, parsed } = state
  const shown = (value: string) => (value === '' ? t('not set') : value)
  const description = values.description.trim()
  const origin = { generated: t('Generated, to review'), suggested: t('Suggested by AI, to review'), '': t('Written by {0}', form.reviewer) }[state.descriptionTag]
  const cost = parsed.costValid ? t('{0} EUR', Number.isInteger(parsed.cost) ? fmt.integer(parsed.cost) : fmt.number(parsed.cost, 2)) : values.cost.trim()
  return (
    <div className={styles.done}>
      <DoneHead>{t('Added to the catalogue as {0}', state.newCourseId)}</DoneHead>
      <CoverFailure state={state} />
      <Facts
        items={[
          { label: t('Title'), value: parsed.title },
          { label: t('Provider'), value: shown(values.provider) },
          { label: t('Provider content ID'), value: shown(values.providerContentId.trim()) },
          { label: t('Category'), value: shown(values.category) },
          { label: t('Duration'), value: parsed.durationKnown ? fmt.duration(parsed.minutes / 60) : t('missing') },
          { label: t('Cost'), value: cost },
          { label: t('URL'), value: shown(parsed.url) },
          { label: t('State'), value: t(values.active ? 'Active' : 'Inactive') },
          { label: t('Description'), value: description ? origin : t('None') },
        ]}
      />
      <div className={styles.doneButtons}>
        <ButtonLink to={paths.training.catalogue}>{t('Back to the catalogue')}</ButtonLink>
        <Button kind="out" onClick={state.reset}>
          {t('Add another course')}
        </Button>
      </div>
    </div>
  )
}

function EditedResult({ form, state }: ResultProps) {
  const { t, fmt } = useI18n()
  const courseId = form.courseId ?? ''
  return (
    <div className={styles.done}>
      <DoneHead>{t('Changes saved')}</DoneHead>
      <CoverFailure state={state} />
      <ul className={styles.changes}>
        {state.changes.map((change) => (
          <li key={change.label}>
            <span className={styles.changeLabel}>{change.label}</span>
            {`: ${change.text}`}
          </li>
        ))}
      </ul>
      {!state.values.active && (
        <div className={styles.soft}>
          <StateBadge state="Inactive" />
          <p className={styles.softParagraph}>
            {t(
              'From {0} nobody can enrol in it or be assigned it. The {1} existing obligations stay in force with their target dates and can still be completed.',
              fmt.date(form.referenceDate),
              fmt.integer(form.pifor?.obligations ?? 0),
            )}
          </p>
        </div>
      )}
      <p className={styles.note}>{t('Recorded in the history and the audit trail as {0}, {1}.', form.reviewer, fmt.date(form.referenceDate))}</p>
      <div className={styles.doneButtons}>
        <ButtonLink to={paths.training.course(courseId)}>{t('Back to the course')}</ButtonLink>
        <ButtonLink to={paths.training.catalogue} kind="out">
          {t('Back to the catalogue')}
        </ButtonLink>
      </div>
    </div>
  )
}

export function CourseFormResult({ form, state }: ResultProps) {
  return form.mode === 'edit' ? <EditedResult form={form} state={state} /> : <AddedResult form={form} state={state} />
}

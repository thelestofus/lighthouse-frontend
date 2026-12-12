import { paths } from '../../app/paths'
import { BackLink } from '../../components/BackLink/BackLink'
import { Button, ButtonLink } from '../../components/Button/Button'
import { Icon } from '../../components/Icon/Icon'
import { PageHeader } from '../../components/Layout/PageHeader'
import { useI18n } from '../../i18n/useI18n'
import type { FieldProblem } from '../../lib/courseForm'
import type { CourseForm } from '../../services/types/training-admin'
import { FieldNote } from './CourseFormFields'
import { CourseFormResult } from './CourseFormResult'
import { CourseProblemText } from './CourseProblemText'
import { AvailabilitySection, CourseSection, DescriptionSection, DurationSection } from './CourseFormSections'
import { CourseImageSection } from './CourseImageSection'
import { useCourseFormState } from './useCourseFormState'
import type { CourseFormState } from './useCourseFormState'
import styles from './CourseForm.module.css'

const MESSAGES: Record<FieldProblem, string> = {
  title: 'Enter a title.',
  titleLong: 'Use at most 300 characters.',
  prov: 'Choose a provider. An active course needs one.',
  url: 'Enter the URL. An active course needs one.',
  urlFmt: 'Enter a full URL that starts with https://.',
  urlLong: 'Use at most 2000 characters.',
  contentIdLong: 'Use at most 200 characters.',
  durNum: 'Use whole hours and minutes, minutes below 60.',
  durZero: 'Leave the duration empty if it is unknown. It is never 0.',
  cost: 'Enter the cost in EUR, 0 if it is free.',
}

const MESSAGE_ORDER: FieldProblem[] = ['title', 'titleLong', 'prov', 'contentIdLong', 'durNum', 'durZero', 'cost', 'url', 'urlFmt', 'urlLong']

function ProblemSummary({ state }: { state: CourseFormState }) {
  const { t } = useI18n()
  if (!state.showProblems || state.problems.length === 0) return null
  const count = state.problems.length
  const ordered = MESSAGE_ORDER.filter((problem) => state.problems.includes(problem))
  return (
    <div role="alert" className={styles.errorBox}>
      <div className={styles.errorHead}>
        <Icon name="bang" />
        {count === 1 ? t('Fix 1 field to save') : t('Fix {0} fields to save', count)}
      </div>
      <ul className={styles.errorList}>
        {ordered.map((problem) => (
          <li key={problem}>{t(MESSAGES[problem])}</li>
        ))}
      </ul>
    </div>
  )
}

function FormActions({ form, state }: { form: CourseForm; state: CourseFormState }) {
  const { t } = useI18n()
  const edit = form.mode === 'edit'
  const cancel = edit && form.courseId ? paths.training.course(form.courseId) : paths.training.catalogue
  return (
    <div className={styles.actions}>
      <ProblemSummary state={state} />
      {state.failure && <CourseProblemText problem={state.failure} adding={!edit} />}
      <div className={styles.buttons}>
        {state.unchanged && (
          <div role="status">
            <FieldNote>{t('Nothing has changed yet.')}</FieldNote>
          </div>
        )}
        <ButtonLink to={cancel} kind="out">
          {t('Cancel')}
        </ButtonLink>
        <Button busy={state.saving} disabled={state.cover.generating} onClick={state.save}>
          {edit ? t('Save changes') : t('Add course')}
        </Button>
      </div>
    </div>
  )
}

function FormHeader({ form, state }: { form: CourseForm; state: CourseFormState }) {
  const { t } = useI18n()
  if (form.mode === 'add') {
    return (
      <>
        <BackLink to={paths.training.catalogue}>{t('Catalogue')}</BackLink>
        <PageHeader title={t('Add course')} subtitle={t('A new catalogue entry. Active courses need a provider and a URL.')} />
      </>
    )
  }
  const title = state.saved ? state.parsed.title : form.initial.title
  const active = state.saved ? state.values.active : form.initial.active
  return (
    <>
      <BackLink to={paths.training.course(form.courseId ?? '')}>{form.initial.title}</BackLink>
      <PageHeader title={t('Edit course')} subtitle={`${form.courseId} · ${title}`} status={active ? 'Active' : 'Inactive'} />
    </>
  )
}

export function CourseFormView({ form }: { form: CourseForm }) {
  const state = useCourseFormState(form)
  return (
    <>
      <FormHeader form={form} state={state} />
      {state.saved ? (
        <CourseFormResult form={form} state={state} />
      ) : (
        <div className={styles.form}>
          <CourseSection form={form} state={state} />
          <DurationSection state={state} />
          <DescriptionSection state={state} />
          <CourseImageSection cover={state.cover} />
          <AvailabilitySection form={form} state={state} />
          <FormActions form={form} state={state} />
        </div>
      )}
    </>
  )
}

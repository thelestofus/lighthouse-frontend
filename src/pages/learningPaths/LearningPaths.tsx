import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { TextField } from '../../components/Form/TextField'
import { Icon } from '../../components/Icon/Icon'
import { Stack } from '../../components/Layout/Blocks'
import { Modal } from '../../components/Modal/Modal'
import { Progress } from '../../components/Progress/Progress'
import { Toast } from '../../components/Toast/Toast'
import { useResource } from '../../hooks/useResource'
import { useI18n } from '../../i18n/useI18n'
import { foldedLowerCase } from '../../lib/text'
import { todayIso } from '../../services/api-pages'
import { assignLearningPath, learningPaths } from '../../services/learning-paths'
import type { PathDefinition } from '../../services/learning-paths'
import type { CatalogueCourseRecord } from '../../services/types/training-admin'
import { PersonFilter } from '../training/dashboard/PersonFilter'
import { PathEditor } from './PathEditor'
import { usePathMutation } from './usePathMutation'
import styles from './Paths.module.css'

interface Person {
  id: string
  name: string
}

type LibraryProps = { person: Person; courses?: never } | { courses: CatalogueCourseRecord[]; person?: never }

function Assignment({ path, person, onClose, onDone }: {
  path: PathDefinition
  person?: Person
  onClose: () => void
  onDone: (message: string) => void
}) {
  const { t, fmt } = useI18n()
  const [selected, setSelected] = useState(person)
  const [date, setDate] = useState('')
  const { run, busy, problem } = usePathMutation(onDone)
  const today = todayIso()
  const assign = () => {
    if (!selected || !date) return
    void run(async () => {
      const result = await assignLearningPath(path, selected.id, date)
      return result.created ? t('Path assigned to {0}, due {1}.', selected.name, fmt.date(date)) : t('{0} already has this path. The deadline was kept.', selected.name)
    })
  }
  return (
    <Modal open onClose={() => !busy && onClose()} title={t('Assign learning path')}
      footer={<><Button kind="out" onClick={onClose} disabled={busy}>{t('Cancel')}</Button><Button onClick={assign} disabled={!selected || !date || date < today} busy={busy}>{t('Assign path')}</Button></>}>
      <Stack gap={16}>
        <strong>{path.title}</strong>
        {selected ? (
          <div className={styles.row}>
            <span>{selected.name}</span>
            {!person && <Button kind="out" size="sm" onClick={() => setSelected(undefined)}>{t('Change person')}</Button>}
          </div>
        ) : <PersonFilter onPick={(item) => setSelected({ id: item.id, name: item.name ?? item.id })} />}
        <TextField type="date" label={t('Target date')} min={today} value={date} onChange={(event) => setDate(event.target.value)} />
        <p className={styles.note}>{t('Mandatory modules count towards path progress only. They do not change compliance.')}</p>
        {problem && <p role="alert" className={styles.problem}>{problem}</p>}
      </Stack>
    </Modal>
  )
}

function Outline({ path }: { path: PathDefinition }) {
  const { t } = useI18n()
  return (
    <ol className={styles.sequence}>
      {path.modules.map((item, index) => (
        <li key={index} className={styles.module}>
          <span className={styles.number}>{index + 1}</span>
          <div className={styles.grow}>
            <strong>{item.title}</strong>
            <div className={styles.note}>{item.courseId} · {item.mandatory ? t('Mandatory') : t('Optional')}{!item.active && ' · ' + t('Inactive')}</div>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function LearningPaths({ person, courses }: LibraryProps) {
  const { t, fmt } = useI18n()
  const library = useResource(() => learningPaths(person?.id), 'paths-' + (person?.id ?? 'catalogue'))
  const [edit, setEdit] = useState<PathDefinition | null>()
  const [assign, setAssign] = useState<PathDefinition>()
  const [message, setMessage] = useState('')
  const [query, setQuery] = useState('')
  const close = () => {
    setEdit(undefined)
    setAssign(undefined)
  }
  const done = (notice: string) => {
    close()
    setMessage(notice)
    setQuery('')
    library.reload()
  }
  const term = foldedLowerCase(query.trim())
  return (
    <Stack gap={16}>
      <div className={styles.row}>
        <div className={styles.grow}>
          <TextField type="search" label={t('Search learning paths')} hiddenLabel placeholder={t('Search learning paths')} value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        {courses && <Button onClick={() => setEdit(null)}><Icon name="add" />{t('New learning path')}</Button>}
      </div>
      <AsyncContent resource={library} skeleton={<p>{t('Loading…')}</p>} error={(retry) => <ErrorState onRetry={retry} />}>
        {(paths) => {
          const shown = paths.filter((path) => foldedLowerCase(path.pathId + ' ' + path.title).includes(term))
          if (!shown.length) return <p>{term ? t('No learning paths match your search.') : t('No learning paths yet.')}</p>
          return (
            <Stack gap={16}>
              {shown.map((path) => (
                <section key={path.pathId} className={styles.path}>
                  <div className={styles.row}>
                    <div className={styles.grow}>
                      <div className={styles.note}>{path.pathId} · {t('Modules')} {path.modules.length}</div>
                      <h2 className={styles.title}>{path.title}</h2>
                    </div>
                    {courses && <Button kind="out" size="sm" onClick={() => setEdit(path)}>{t('Edit')}</Button>}
                    {path.assignedOn ? (
                      <div>
                        {path.percent !== null && <Progress percent={path.percent} label={fmt.number(path.percent) + '%'} />}
                        <div className={styles.note}>{path.dueOn ? t('Due {0}', fmt.date(path.dueOn)) : t('Assigned')}</div>
                      </div>
                    ) : path.available ? (
                      <Button size="sm" onClick={() => setAssign(path)}>{t('Assign path')}</Button>
                    ) : <span className={styles.problem}>{t('Unavailable for assignment')}</span>}
                  </div>
                  <details open={shown.length === 1}>
                    <summary className={styles.summary}>{t('Course sequence')}</summary>
                    <Outline path={path} />
                  </details>
                </section>
              ))}
            </Stack>
          )
        }}
      </AsyncContent>
      {edit !== undefined && courses && <PathEditor path={edit} courses={courses} onClose={close} onDone={done} />}
      {assign && <Assignment path={assign} person={person} onClose={close} onDone={done} />}
      <Toast open={Boolean(message)} autoHideMs={5000} onClose={() => setMessage('')}>{message}</Toast>
    </Stack>
  )
}

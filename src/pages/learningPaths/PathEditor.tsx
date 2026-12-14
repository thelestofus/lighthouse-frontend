import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { SearchPicker } from '../../components/Form/SearchPicker'
import { TextField } from '../../components/Form/TextField'
import { Icon } from '../../components/Icon/Icon'
import { Stack } from '../../components/Layout/Blocks'
import { Modal } from '../../components/Modal/Modal'
import { useI18n } from '../../i18n/useI18n'
import { saveLearningPath } from '../../services/learning-paths'
import type { PathCourse, PathDefinition } from '../../services/learning-paths'
import type { CatalogueCourseRecord } from '../../services/types/training-admin'
import { usePathMutation } from './usePathMutation'
import styles from './Paths.module.css'

interface EditorProps {
  path: PathDefinition | null
  courses: CatalogueCourseRecord[]
  onClose: () => void
  onDone: (message: string) => void
}

export function PathEditor({ path, courses, onClose, onDone }: EditorProps) {
  const { t } = useI18n()
  const [title, setTitle] = useState(path?.title ?? '')
  const [modules, setModules] = useState<PathCourse[]>(path?.modules ?? [])
  const [picked, setPicked] = useState('')
  const { busy, problem, run } = usePathMutation(onDone)
  const options = courses.filter((course) => course.active && !modules.some((item) => item.courseId === course.id))
  const valid = title.trim() && modules.some((item) => item.mandatory) && modules.every((item) => item.active)

  const add = () => {
    const course = options.find((option) => option.id === picked)
    if (!course) return
    setModules([...modules, { courseId: course.id, title: course.title, active: true, mandatory: true }])
    setPicked('')
  }

  const move = (from: number, to: number) => {
    const next = [...modules]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    setModules(next)
  }

  const save = () => run(async () => {
    await saveLearningPath(path, title, modules)
    return t('Learning path saved.')
  })

  return (
    <Modal open onClose={() => !busy && onClose()} width={720} title={path ? t('Edit learning path') : t('New learning path')}
      footer={<><Button kind="out" disabled={busy} onClick={onClose}>{t('Cancel')}</Button><Button busy={busy} disabled={!valid} onClick={save}>{t('Save learning path')}</Button></>}>
      <Stack gap={16}>
        <TextField label={t('Path name')} value={title} maxLength={160} onChange={(event) => setTitle(event.target.value)} />
        {path && <p className={styles.note}>{t('Changes apply to everyone on this path. Completed courses keep their credit.')}</p>}
        <SearchPicker label={t('Course')} placeholder={t('Search by title, provider or code')} value={picked} onChange={setPicked}
          options={options.map((course) => ({ value: course.id, label: course.title, meta: course.id + ' · ' + course.provider }))} />
        <div className={styles.row}>
          <Button kind="out" size="sm" onClick={add} disabled={!picked || modules.length >= 100}><Icon name="add" />{t('Add module')}</Button>
          <span className={styles.note}>{t('Choose at least one mandatory module.')}</span>
        </div>
        {modules.length > 0 && (
          <ol className={styles.sequence}>
            {modules.map((item, index) => (
              <li key={item.courseId} className={styles.module}>
                <span className={styles.number}>{index + 1}</span>
                <div className={styles.grow}>
                  <strong>{item.title}</strong>
                  {!item.active && <p className={styles.problem}>{t('Remove this inactive course to save.')}</p>}
                  <label className={styles.checkbox}>
                    <input type="checkbox" checked={item.mandatory} onChange={() => setModules(modules.map((row) => row === item ? { ...row, mandatory: !row.mandatory } : row))} />
                    {t('Mandatory')}
                  </label>
                </div>
                <div className={styles.controls}>
                  <Button kind="ghost" size="sm" aria-label={t('Move {0} up', item.title)} disabled={index === 0} onClick={() => move(index, index - 1)}>
                    <span className={styles.up}><Icon name="chevronDown" /></span>
                  </Button>
                  <Button kind="ghost" size="sm" aria-label={t('Move {0} down', item.title)} disabled={index === modules.length - 1} onClick={() => move(index, index + 1)}><Icon name="chevronDown" /></Button>
                  <Button kind="ghost" size="sm" aria-label={t('Remove {0}', item.title)} onClick={() => setModules(modules.filter((row) => row !== item))}><Icon name="close" /></Button>
                </div>
              </li>
            ))}
          </ol>
        )}
        {problem && <p role="alert" className={styles.problem}>{problem}</p>}
      </Stack>
    </Modal>
  )
}

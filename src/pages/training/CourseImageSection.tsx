import { useId, useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { Button } from '../../components/Button/Button'
import { Icon } from '../../components/Icon/Icon'
import { Section } from '../../components/Layout/Section'
import { Tag } from '../../components/Tag/Tag'
import { useI18n } from '../../i18n/useI18n'
import { COVER_TYPES } from '../../services/course-cover'
import { FieldNote, FieldProblemText } from './CourseFormFields'
import type { CourseCoverState } from './useCourseCover'
import styles from './CourseImage.module.css'

function GenerateRow({ cover }: { cover: CourseCoverState }) {
  const { t } = useI18n()
  if (cover.generation === 'off') return null
  const note = cover.generation === 'ready' ? t('Rocky uses the fields above. The image has no text or logos.') : t('Fill in every other field to let Rocky create a cover.')
  return (
    <div className={styles.generate}>
      <Button kind="out" size="sm" busy={cover.generating} disabled={cover.generation !== 'ready'} onClick={cover.generate}>
        <Icon name="rocky" size={16} />
        {cover.image ? t('Generate another with Rocky') : t('Generate with Rocky')}
      </Button>
      <div role="status">
        <FieldNote>{cover.generating ? t('Rocky is creating the cover. It can take up to a minute.') : note}</FieldNote>
      </div>
    </div>
  )
}

export function CourseImageSection({ cover }: { cover: CourseCoverState }) {
  const { t } = useI18n()
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const { image } = cover

  const drop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setDragging(false)
    cover.pick(event.dataTransfer.files)
  }
  const tag = image?.origin === 'generated' && <Tag tone="ai">{t('Generated, to review')}</Tag>

  return (
    <Section title={t('Cover image')} actions={tag}>
      <input
        ref={input}
        id={id}
        type="file"
        accept={COVER_TYPES.join(',')}
        className={styles.fileInput}
        onChange={(event) => {
          cover.pick(event.target.files)
          event.target.value = ''
        }}
      />
      {image ? (
        <div className={styles.preview}>
          <img src={image.url} alt={t('Cover image of the course')} className={styles.image} />
          <div className={styles.meta}>
            {image.name && <span className={styles.name}>{image.name}</span>}
            <div className={styles.actions}>
              <Button kind="out" size="sm" onClick={() => input.current?.click()}>
                {t('Replace')}
              </Button>
              <Button kind="ghost" size="sm" onClick={cover.remove}>
                {t('Remove')}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <label
          htmlFor={id}
          className={dragging ? styles.dropActive : styles.drop}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={drop}
        >
          <Icon name="upload" size={24} strokeWidth={1.5} tone="muted" />
          <span className={styles.dropText}>{t('Drop an image here or choose a file')}</span>
          <span className={styles.hint}>{t('Optional. PNG, JPG or WebP, up to 5 MB. Shown on the course card.')}</span>
        </label>
      )}
      <GenerateRow cover={cover} />
      <FieldProblemText show={cover.invalid}>{t('Choose a PNG, JPG or WebP image up to 5 MB.')}</FieldProblemText>
      <FieldProblemText show={cover.failed}>{t('Rocky could not create a cover right now. Try again or choose a file.')}</FieldProblemText>
      <FieldProblemText show={cover.busySeconds !== null}>{t('Too many covers in a short time. Try again in {0} seconds.', cover.busySeconds ?? 0)}</FieldProblemText>
    </Section>
  )
}

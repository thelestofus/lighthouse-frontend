import { useEffect, useId, useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { Button } from '../../components/Button/Button'
import { Icon } from '../../components/Icon/Icon'
import { Section } from '../../components/Layout/Section'
import { useI18n } from '../../i18n/useI18n'
import { FieldProblemText } from './CourseFormFields'
import styles from './CourseImage.module.css'

const TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_BYTES = 5 * 1024 * 1024

interface CoverImage {
  url: string
  name: string
}

export function CourseImageSection() {
  const { t } = useI18n()
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [image, setImage] = useState<CoverImage | null>(null)
  const [problem, setProblem] = useState(false)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    if (!image) return undefined
    return () => URL.revokeObjectURL(image.url)
  }, [image])

  const pick = (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    if (!TYPES.includes(file.type) || file.size > MAX_BYTES) {
      setProblem(true)
      return
    }
    setProblem(false)
    setImage({ url: URL.createObjectURL(file), name: file.name })
  }
  const drop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setDragging(false)
    pick(event.dataTransfer.files)
  }

  return (
    <Section title={t('Cover image')}>
      <input
        ref={input}
        id={id}
        type="file"
        accept={TYPES.join(',')}
        className={styles.fileInput}
        onChange={(event) => {
          pick(event.target.files)
          event.target.value = ''
        }}
      />
      {image ? (
        <div className={styles.preview}>
          <img src={image.url} alt={t('Cover image of the course')} className={styles.image} />
          <div className={styles.meta}>
            <span className={styles.name}>{image.name}</span>
            <div className={styles.actions}>
              <Button kind="out" size="sm" onClick={() => input.current?.click()}>
                {t('Replace')}
              </Button>
              <Button kind="ghost" size="sm" onClick={() => setImage(null)}>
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
      <FieldProblemText show={problem}>{t('Choose a PNG, JPG or WebP image up to 5 MB.')}</FieldProblemText>
    </Section>
  )
}

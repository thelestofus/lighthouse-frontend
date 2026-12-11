import { AnswerParagraph } from '../../../components/Assistant/AIAnswer'
import { Lines } from '../../../components/Layout/Blocks'
import { useI18n } from '../../../i18n/useI18n'
import type { AssistantBlock } from '../../../services/types/employee-learning'
import { NoteBox } from '../learning/NoteBox'
import type { RenderValue } from '../learning/useRenderValue'
import styles from './Assistant.module.css'

function decode(text: string): string {
  return text.replace(/&#39;/g, "'")
}

export function AnswerBlock({ block, render }: { block: AssistantBlock; render: RenderValue }) {
  const { t, fmt } = useI18n()
  switch (block.type) {
    case 'paragraph':
      return <AnswerParagraph>{render(block.text)}</AnswerParagraph>
    case 'note':
      return (
        <NoteBox icon={block.icon} tone={block.icon === 'bang' ? 'amber' : 'muted'}>
          {block.lead && <b className={styles.lead}>{t(block.lead)}</b>}
          {block.lead ? ` ${decode(t(block.text))}` : decode(t(block.text))}
        </NoteBox>
      )
    case 'lines':
      return (
        <div>
          <Lines items={block.lines.map((line) => ({ label: render(line.label), value: render(line.value) }))} />
        </div>
      )
    case 'plan':
      return (
        <div>
          <Lines items={block.items.map((item, index) => ({ label: `${index + 1}. ${item.title}`, value: <span className={styles.nowrap}>{fmt.duration(item.hours)}</span> }))} />
        </div>
      )
  }
}

import type { MouseEvent, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { useI18n } from '../../i18n/useI18n'
import { answerBlocks, inlineParts, requestIdOf } from '../../lib/answerMarkdown'
import type { AnswerBlock, InlinePart } from '../../lib/answerMarkdown'
import { cx } from '../../lib/cx'
import { useSession } from '../../session/useSession'
import { StateBadge } from '../StateBadge/StateBadge'
import type { StateKey } from '../StateBadge/StateBadge'
import { answerLinksFor } from './answerLinks'
import type { AnswerLinks } from './answerLinks'
import styles from './AnswerContent.module.css'

const TERMS: Record<string, { label: string; state?: StateKey }> = {
  NON_COMPLIANT: { label: 'Non-Compliant', state: 'Non-Compliant' },
  AT_RISK: { label: 'At Risk', state: 'At Risk' },
  COMPLIANT: { label: 'Compliant', state: 'Compliant' },
  NOT_APPLICABLE: { label: 'Not Applicable', state: 'Not Applicable' },
  UNRESOLVED: { label: 'Unresolved', state: 'Unresolved' },
  COMPLETED: { label: 'Completed', state: 'Completed' },
  NOT_COMPLETED: { label: 'Not Completed', state: 'Not Completed' },
  IN_PROGRESS: { label: 'In Progress', state: 'In Progress' },
  NOT_STARTED: { label: 'Not Started', state: 'Not Started' },
  PENDING: { label: 'Pending', state: 'Pending' },
  APPROVED: { label: 'Approved', state: 'Approved' },
  REJECTED: { label: 'Rejected', state: 'Rejected' },
  IMPLEMENTED: { label: 'Implemented' },
  MANAGER: { label: 'Manager' },
  TRAINING: { label: 'Training' },
  FINANCE: { label: 'Finance' },
  PENDING_VALIDATION: { label: 'Pending validation' },
  VALIDATED: { label: 'Validated' },
  EXPIRED: { label: 'Expired' },
  ACCEPTED: { label: 'Accepted' },
  OVERDUE: { label: 'Overdue' },
  DUE_SOON: { label: 'Due soon' },
  OPEN: { label: 'Not due yet' },
}

const isTerm = (token: string): boolean => token in TERMS

function EntityLink({ id, to, label }: { id: string; to: string | null; label: string }) {
  if (to === null) return <span className={styles.entity}>{id}</span>
  return (
    <Link to={to} className={styles.entityLink} aria-label={label}>
      {id}
    </Link>
  )
}

function Part({ part, links }: { part: InlinePart; links: AnswerLinks }): ReactNode {
  const { t, fmt } = useI18n()
  if (part.kind === 'strong') return <strong>{part.value}</strong>
  if (part.kind === 'code') return <code className={styles.code}>{part.value}</code>
  if (part.kind === 'date') return fmt.date(part.value)
  if (part.kind === 'request') return <EntityLink id={part.value} to={links.request?.(part.value) ?? null} label={t('Open request {0}', part.value)} />
  if (part.kind === 'course') return <EntityLink id={part.value} to={links.course?.(part.value) ?? null} label={t('Open course {0}', part.value)} />
  if (part.kind === 'term') {
    const term = TERMS[part.value]
    return term.state ? <StateBadge state={term.state} /> : t(term.label)
  }
  return part.value
}

function Inline({ text, links }: { text: string; links: AnswerLinks }) {
  return (
    <>
      {inlineParts(text, isTerm).map((part, index) => (
        <Part key={index} part={part} links={links} />
      ))}
    </>
  )
}

function interactive(target: EventTarget): boolean {
  return target instanceof Element && target.closest('a, button, input, select, textarea, summary') !== null
}

function Table({ block, links }: { block: Extract<AnswerBlock, { kind: 'table' }>; links: AnswerLinks }) {
  const navigate = useNavigate()
  const go = (event: MouseEvent<HTMLTableRowElement>, to: string) => {
    if (interactive(event.target)) return
    if ((window.getSelection()?.toString() ?? '') !== '') return
    void navigate(to)
  }
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            {block.head.map((cell, index) => (
              <th key={index} scope="col">
                <Inline text={cell} links={links} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => {
            const requestId = requestIdOf(row)
            const to = requestId && links.request ? links.request(requestId) : null
            return (
              <tr key={rowIndex} className={cx(to !== null && styles.rowLink)} onClick={to === null ? undefined : (event) => go(event, to)}>
                {row.map((cell, index) => (
                  <td key={index}>
                    <Inline text={cell} links={links} />
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Block({ block, links }: { block: AnswerBlock; links: AnswerLinks }): ReactNode {
  if (block.kind === 'heading') return <h3 className={styles.heading}><Inline text={block.text} links={links} /></h3>
  if (block.kind === 'paragraph') return <p className={styles.paragraph}><Inline text={block.text} links={links} /></p>
  if (block.kind === 'list') {
    const items = block.items.map((item, index) => (
      <li key={index}>
        <Inline text={item} links={links} />
      </li>
    ))
    return block.ordered ? <ol className={styles.list}>{items}</ol> : <ul className={styles.list}>{items}</ul>
  }
  return <Table block={block} links={links} />
}

export function AnswerContent({ lines }: { lines: readonly string[] }) {
  const { current } = useSession()
  const links = answerLinksFor(current?.role)
  return (
    <>
      {answerBlocks(lines).map((block, index) => (
        <Block key={index} block={block} links={links} />
      ))}
    </>
  )
}

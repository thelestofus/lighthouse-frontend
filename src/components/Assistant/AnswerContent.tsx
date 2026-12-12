import type { MouseEvent, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { useI18n } from '../../i18n/useI18n'
import { answerBlocks, cellEntityOf, entityIdOf, entityOrderOf, idColumnsOf, inlineParts, leadingNumber, plainCell, requestIdOf, tableView } from '../../lib/answerMarkdown'
import type { EntityKind } from '../../lib/answerMarkdown'
import { csvBlob, toCsv } from '../../lib/csv'
import { Button, ButtonLink } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import type { AnswerBlock, InlinePart } from '../../lib/answerMarkdown'
import { cx } from '../../lib/cx'
import { useSession } from '../../session/useSession'
import type { DecisionRequest } from '../../services/types/ask'
import { VisuallyHidden } from '../Layout/Blocks'
import { StateBadge } from '../StateBadge/StateBadge'
import type { StateKey } from '../StateBadge/StateBadge'
import { useAnswerEntities } from '../../hooks/useAnswerEntities'
import { answerLinksFor } from './answerLinks'
import { DecisionActions } from './DecisionActions'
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
  NOT_COUNTED: { label: 'Not counted' },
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

function EntityText({ text, links }: { text: string; links: AnswerLinks }) {
  const { t } = useI18n()
  return (
    <>
      {links.entities.split(text).map((segment, index) =>
        segment.kind === 'text' ? (
          segment.value
        ) : (
          <Link key={index} to={segment.entity.to} className={styles.entityLink} aria-label={t('Open {0}', segment.entity.name)}>
            {segment.value}
          </Link>
        ),
      )}
    </>
  )
}

const OPEN_LABEL: Record<EntityKind, string> = { request: 'Open request {0}', course: 'Open course {0}', certification: 'Open certification {0}' }

function Cell({ text, column, links }: { text: string; column: EntityKind | null; links: AnswerLinks }) {
  const { t } = useI18n()
  const entity = cellEntityOf(text, column)
  if (entity === null) return <Inline text={text} links={links} />
  return <EntityLink id={entity.id} to={links[entity.kind]?.(entity.id) ?? null} label={t(OPEN_LABEL[entity.kind], entity.id)} />
}

function Part({ part, links }: { part: InlinePart; links: AnswerLinks }): ReactNode {
  const { t, fmt } = useI18n()
  if (part.kind === 'strong') return <strong><EntityText text={part.value} links={links} /></strong>
  if (part.kind === 'code') return <code className={styles.code}>{part.value}</code>
  if (part.kind === 'date') return fmt.date(part.value)
  if (part.kind === 'request') return <EntityLink id={part.value} to={links.request?.(part.value) ?? null} label={t('Open request {0}', part.value)} />
  if (part.kind === 'course') return <EntityLink id={part.value} to={links.course?.(part.value) ?? null} label={t('Open course {0}', part.value)} />
  if (part.kind === 'certification') return <EntityLink id={part.value} to={links.certification?.(part.value) ?? null} label={t('Open certification {0}', part.value)} />
  if (part.kind === 'term') {
    const term = TERMS[part.value]
    return term.state ? <StateBadge state={term.state} /> : t(term.label)
  }
  return <EntityText text={part.value} links={links} />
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

type Decisions = ReadonlyMap<string, DecisionRequest>
type TableBlock = Extract<AnswerBlock, { kind: 'table' }>

function Stats({ block, links }: { block: TableBlock; links: AnswerLinks }) {
  return (
    <dl className={styles.stats}>
      {block.head.map((label, index) => (
        <div key={index} className={styles.stat}>
          <dt className={styles.statLabel}><Inline text={label} links={links} /></dt>
          <dd className={styles.statValue}>{plainCell(block.rows[0][index] ?? '')}</dd>
        </div>
      ))}
    </dl>
  )
}

function Bars({ block, links }: { block: TableBlock; links: AnswerLinks }) {
  const max = Math.max(1, ...block.rows.map((row) => leadingNumber(row[1]) ?? 0))
  return (
    <ol className={styles.bars} aria-label={plainCell(block.head.join(' · '))}>
      {block.rows.map((row, index) => (
        <li key={index} className={styles.bar}>
          <span className={styles.barLabel}><Inline text={row[0]} links={links} /></span>
          <span aria-hidden="true" className={styles.barTrack}>
            <progress className={styles.barFill} max={max} value={leadingNumber(row[1]) ?? 0} />
          </span>
          <span className={styles.barValue}>{plainCell(row[1])}</span>
        </li>
      ))}
    </ol>
  )
}

function exportCsv(block: TableBlock) {
  const url = URL.createObjectURL(csvBlob(toCsv(block.head.map(plainCell), block.rows.map((row) => row.map(plainCell)))))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'lighthouse-answer.csv'
  anchor.click()
  URL.revokeObjectURL(url)
}

function TableActions({ block, links, requestRows }: { block: TableBlock; links: AnswerLinks; requestRows: boolean }) {
  const { t } = useI18n()
  return (
    <div className={styles.tableActions}>
      {requestRows && links.requests && <ButtonLink to={links.requests}>{t('Open in Approvals')}</ButtonLink>}
      <Button kind="out" onClick={() => exportCsv(block)}><Icon name="download" />{t('Export CSV')}</Button>
    </div>
  )
}

function Rows({ block, links, decisions }: { block: TableBlock; links: AnswerLinks; decisions: Decisions }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const decidable = block.rows.some((row) => decisions.has(requestIdOf(row) ?? ''))
  const columns = idColumnsOf(block.head)
  const order = entityOrderOf(columns)
  const targetOf = (row: readonly string[]): string | null => {
    for (const kind of order) {
      const id = entityIdOf(row, columns, kind)
      const link = links[kind]
      if (id && link) return link(id)
    }
    for (const cell of row) {
      const entity = links.entities.find(plainCell(cell))
      if (entity) return entity.to
    }
    return null
  }
  const requestRows = links.request !== null && block.rows.some((row) => requestIdOf(row) !== null)
  const linked = block.rows.some((row) => targetOf(row) !== null)
  const go = (event: MouseEvent<HTMLTableRowElement>, to: string) => {
    if (interactive(event.target)) return
    if ((window.getSelection()?.toString() ?? '') !== '') return
    void navigate(to)
  }
  return (
    <>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              {block.head.map((cell, index) => (
                <th key={index} scope="col">
                  <Inline text={cell} links={links} />
                </th>
              ))}
              {decidable && <th scope="col"><VisuallyHidden>{t('Actions')}</VisuallyHidden></th>}
              {linked && <th scope="col"><VisuallyHidden>{t('Open')}</VisuallyHidden></th>}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, rowIndex) => {
              const requestId = requestIdOf(row)
              const to = targetOf(row)
              const decision = requestId ? decisions.get(requestId) : undefined
              return (
                <tr key={rowIndex} className={cx(to !== null && styles.rowLink)} onClick={to === null ? undefined : (event) => go(event, to)}>
                  {row.map((cell, index) => {
                    const content = <Cell text={cell} column={columns[index] ?? null} links={links} />
                    return index === 0 ? <th key={index} scope="row" className={styles.rowHead}>{content}</th> : <td key={index}>{content}</td>
                  })}
                  {decidable && <td className={styles.decisionCell}>{decision && <DecisionActions request={decision} />}</td>}
                  {linked && (
                    <td className={styles.goCell}>
                      {to !== null && <Link to={to} className={styles.rowGo} aria-hidden="true" tabIndex={-1}><Icon name="chevronRight" /></Link>}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <TableActions block={block} links={links} requestRows={requestRows} />
    </>
  )
}

function Table({ block, links, decisions }: { block: TableBlock; links: AnswerLinks; decisions: Decisions }) {
  const view = tableView(block.head, block.rows)
  if (view === 'stats') return <Stats block={block} links={links} />
  if (view === 'bars') return <Bars block={block} links={links} />
  return <Rows block={block} links={links} decisions={decisions} />
}

function Block({ block, links, decisions }: { block: AnswerBlock; links: AnswerLinks; decisions: Decisions }): ReactNode {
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
  return <Table block={block} links={links} decisions={decisions} />
}

const NO_DECISIONS: readonly DecisionRequest[] = []

export function AnswerContent({ lines, decisions = NO_DECISIONS }: { lines: readonly string[]; decisions?: readonly DecisionRequest[] }) {
  const { current } = useSession()
  const entities = useAnswerEntities(current?.role)
  const links = answerLinksFor(current?.role, entities)
  const byId = new Map(decisions.map((request) => [request.requestId, request]))
  return (
    <>
      {answerBlocks(lines).map((block, index) => (
        <Block key={index} block={block} links={links} decisions={byId} />
      ))}
    </>
  )
}

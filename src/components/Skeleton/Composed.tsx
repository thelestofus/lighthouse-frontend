import { cx } from '../../lib/cx'
import widths from '../../styles/widths.module.css'
import { Card, Grid, Stack, TwoColumns } from '../Layout/Blocks'
import { Skeleton, SkeletonBar, SkeletonBox } from './Skeleton'
import styles from './Composed.module.css'

const TABLE_ROWS = 10
const CARD_COUNT = 12
const COLUMN_WIDTHS = [30, 20, 15, 20, 15] as const

function range(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index)
}

export function PageHeaderSkeleton() {
  return (
    <div className={styles.header}>
      <SkeletonBar size="title" width={40} />
      <SkeletonBar width={60} />
    </div>
  )
}

export function TableSkeleton() {
  return (
    <div>
      {range(TABLE_ROWS + 1).map((row) => (
        <div key={row} className={styles.tableRow}>
          {COLUMN_WIDTHS.map((width, column) => (
            <div key={column} className={cx(styles.cell, widths[`w${width}`])}>
              <SkeletonBar width={row === 0 ? 50 : 80} />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

export function CardGridSkeleton() {
  return (
    <Grid min={260} gap={16}>
      {range(CARD_COUNT).map((card) => (
        <div key={card} className={styles.catalogueCard}>
          <SkeletonBox height={120} />
          <div className={styles.cardBody}>
            <SkeletonBar width={90} />
            <SkeletonBar width={60} />
            <SkeletonBar width={40} />
          </div>
        </div>
      ))}
    </Grid>
  )
}

export function DetailSkeleton() {
  const main = (
    <>
      <Card>
        <div className={styles.cardBody}>
          <SkeletonBar width={30} />
          <SkeletonBar />
          <SkeletonBar width={90} />
          <SkeletonBar width={70} />
        </div>
      </Card>
      <SkeletonBox height={180} />
    </>
  )
  const side = (
    <Card>
      <div className={styles.cardBody}>
        <SkeletonBar width={50} />
        <SkeletonBar />
        <SkeletonBar width={80} />
        <SkeletonBar width={60} />
      </div>
    </Card>
  )
  return <TwoColumns main={main} side={side} />
}

export function TablePageSkeleton() {
  return (
    <Skeleton>
      <Stack gap={32}>
        <PageHeaderSkeleton />
        <TableSkeleton />
      </Stack>
    </Skeleton>
  )
}

export function CataloguePageSkeleton() {
  return (
    <Skeleton>
      <Stack gap={32}>
        <PageHeaderSkeleton />
        <CardGridSkeleton />
      </Stack>
    </Skeleton>
  )
}

export function DetailPageSkeleton() {
  return (
    <Skeleton>
      <Stack gap={32}>
        <PageHeaderSkeleton />
        <DetailSkeleton />
      </Stack>
    </Skeleton>
  )
}

import { dataSource, loadData } from './client'
import { fetchLatestAiQualityRun } from './compliance-runs-api'
import type { AiQualityItemWire, AiQualityRunWire } from './types/compliance-api'
import type { QualityData, QualityItem, QualityRun } from './types/training-ops'

function itemOf(item: AiQualityItemWire): QualityItem {
  const { position, role, language, question, metric, expected, actual, matched } = item
  return { position, role, language, question, metric, expected, actual, matched }
}

function runOf(run: AiQualityRunWire): QualityRun {
  return { executedAt: run.executedAt, mode: run.mode, environment: run.environment, counts: run.counts, items: run.items.map(itemOf) }
}

export function getQuality(): Promise<QualityData> {
  return loadData<QualityData>('admin/quality')
}

export function qualityRunsLive(): boolean {
  return dataSource() === 'api'
}

export async function getQualityRun(): Promise<QualityRun | null> {
  const run = await fetchLatestAiQualityRun()
  return run && runOf(run)
}

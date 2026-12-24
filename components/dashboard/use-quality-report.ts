'use client'

import useSWR from 'swr'
import { parseQualityReport, type DataQualityReport } from '@/lib/dashboard/quality'

export const QUALITY_REPORT_URL = '/data/data_quality_report.json'

async function fetchQualityReport(url: string): Promise<DataQualityReport> {
  let response: Response
  try {
    response = await fetch(url)
  } catch {
    throw new Error('The data quality report could not be reached. Check your connection and try again.')
  }

  if (response.status === 404) {
    throw new Error(
      'The generated data quality report was not found. Run pipeline/cleaning.py to produce data_quality_report.json.',
    )
  }
  if (!response.ok) {
    throw new Error(`The data quality report could not be loaded (HTTP ${response.status}).`)
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new Error('The data quality report is not valid JSON.')
  }

  const report = parseQualityReport(payload)
  if (!report) {
    throw new Error('The data quality report is missing required fields.')
  }
  return report
}

export interface QualityReportState {
  report: DataQualityReport | null
  error: Error | null
  isLoading: boolean
  retry: () => void
}

export function useQualityReport(): QualityReportState {
  const { data, error, isLoading, mutate } = useSWR<DataQualityReport>(
    QUALITY_REPORT_URL,
    fetchQualityReport,
    { revalidateOnFocus: false, revalidateIfStale: false },
  )

  return {
    report: data ?? null,
    error: error instanceof Error ? error : error ? new Error('Could not load the data quality report.') : null,
    isLoading: isLoading && !data,
    retry: () => {
      void mutate()
    },
  }
}

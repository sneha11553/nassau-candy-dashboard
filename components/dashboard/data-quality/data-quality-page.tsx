'use client'

import {
  CheckCircle2,
  CircleMinus,
  CopyX,
  Database,
  FileWarning,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDashboardReady } from '../dashboard-provider'
import { useQualityReport } from '../use-quality-report'
import { EmptyState } from '../ui/empty-state'
import { KpiCard } from '../ui/kpi-card'
import { Panel } from '../ui/panel'
import { StatusBadge } from '../ui/status-badge'
import { formatNumber, formatPercent } from '@/lib/dashboard/format'
import {
  baseFileName,
  duplicateRowIdCount,
  isFactoryMappingVerified,
  summarizeColumnMissing,
  type DataQualityReport,
} from '@/lib/dashboard/quality'

type BadgeTone = 'positive' | 'warning' | 'neutral' | 'brand' | 'negative'

interface IssueRow {
  issue: string
  detail: string
  affected: number
  treatment: string
  status: { label: string; tone: BadgeTone }
}

function buildIssueRows(report: DataQualityReport): IssueRow[] {
  const duplicateRows = duplicateRowIdCount(report)
  const missing = summarizeColumnMissing(report)
  const removed = report.rows_removed
  const imputed = report.units_imputed
  const gpMismatches = report.gp_mismatches_flagged
  const unmatchedRows = report.unmatched_product_rows
  const removedShare = report.rows_read > 0 ? (removed / report.rows_read) * 100 : 0

  return [
    {
      issue: 'Duplicate Row IDs',
      detail: duplicateRows > 0 ? 'Rows sharing a Row ID' : 'No duplicate Row IDs found',
      affected: duplicateRows,
      treatment: 'First occurrence kept; later rows removed',
      status:
        duplicateRows > 0
          ? { label: 'Resolved', tone: 'warning' }
          : { label: 'Passed', tone: 'positive' },
    },
    {
      issue: 'Missing values',
      detail:
        missing.checked === 0
          ? 'Column-level counts unavailable'
          : missing.missingColumns.length > 0
            ? `${formatNumber(missing.missingColumns.length)} of ${formatNumber(missing.checked)} columns affected`
            : `${formatNumber(missing.checked)} source columns checked`,
      affected: missing.totalMissing,
      treatment: 'Key-field rows removed; Cost / Gross Profit derived where possible',
      status:
        missing.totalMissing > 0
          ? { label: 'Resolved', tone: 'warning' }
          : { label: 'Passed', tone: 'positive' },
    },
    {
      issue: 'Invalid records removed',
      detail:
        removed === 0
          ? 'All source rows passed validation'
          : `${formatPercent(removedShare)} of raw records`,
      affected: removed,
      treatment: 'Rows failing cleaning validation removed',
      status:
        removed > 0
          ? { label: 'Resolved', tone: 'warning' }
          : { label: 'Passed', tone: 'positive' },
    },
    {
      issue: 'Imputed values',
      detail: imputed === 0 ? 'No Units imputation required' : 'Missing or non-positive Units',
      affected: imputed,
      treatment: 'Product median, falling back to overall median',
      status:
        imputed > 0
          ? { label: 'Imputed', tone: 'brand' }
          : { label: 'Not required', tone: 'neutral' },
    },
    {
      issue: 'Gross Profit consistency',
      detail:
        gpMismatches === 0
          ? 'Gross Profit = Sales − Cost within tolerance'
          : 'Gross Profit ≠ Sales − Cost (tolerance 0.01)',
      affected: gpMismatches,
      treatment: 'Kept as reported; flagged only, not corrected',
      status:
        gpMismatches > 0
          ? { label: 'Flagged', tone: 'warning' }
          : { label: 'Consistent', tone: 'positive' },
    },
    {
      issue: 'Unmatched products',
      detail:
        report.unmatched_products_count === 0
          ? 'Every product mapped to a factory'
          : `${formatNumber(report.unmatched_products_count)} products with no factory match`,
      affected: unmatchedRows,
      treatment: 'Kept with Factory blank; listed in unmatched_products.csv',
      status:
        unmatchedRows > 0
          ? { label: 'Needs review', tone: 'warning' }
          : { label: 'Complete', tone: 'positive' },
    },
  ]
}

function IssueDetailsPanel({ report }: { report: DataQualityReport }) {
  const rows = buildIssueRows(report)
  return (
    <Panel
      className="xl:col-span-7"
      title="Issue details"
      bodyClassName="px-0 pb-0"
      footer="Counts are read from the generated cleaning report. Removal checks can overlap."
    >
      <Table className="min-w-[620px]">
        <TableHeader>
          <TableRow className="border-border hover:bg-transparent">
            <TableHead className="h-9 text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
              Issue
            </TableHead>
            <TableHead className="h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
              Affected records
            </TableHead>
            <TableHead className="h-9 text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
              Treatment applied
            </TableHead>
            <TableHead className="h-9 text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
              Validation status
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.issue} className="border-border/80 hover:bg-muted/60">
              <TableCell className="py-2.5 whitespace-normal">
                <span className="block text-[12.5px] leading-5 font-medium text-foreground">
                  {row.issue}
                </span>
                <span className="mt-0.5 block text-[11.5px] leading-4 text-muted-foreground">
                  {row.detail}
                </span>
              </TableCell>
              <TableCell className="tnum py-2.5 text-right text-[12.5px] leading-5 font-medium text-foreground">
                {formatNumber(row.affected)}
              </TableCell>
              <TableCell className="max-w-[220px] py-2.5 text-[12px] leading-5 whitespace-normal text-muted-foreground">
                {row.treatment}
              </TableCell>
              <TableCell className="py-2.5">
                <StatusBadge tone={row.status.tone}>{row.status.label}</StatusBadge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Panel>
  )
}

function MissingValuesPanel({ report }: { report: DataQualityReport }) {
  const summary = summarizeColumnMissing(report)
  return (
    <Panel
      className="xl:col-span-5"
      title="Missing values by column"
      action={
        <StatusBadge tone={summary.totalMissing > 0 ? 'warning' : 'positive'}>
          {summary.totalMissing > 0 ? `${formatNumber(summary.totalMissing)} missing` : 'All complete'}
        </StatusBadge>
      }
      footer={
        summary.unavailableColumns.length > 0
          ? `Not reported in source columns: ${summary.unavailableColumns.join(', ')}.`
          : `${formatNumber(summary.checked)} raw source columns checked.`
      }
    >
      {summary.missingColumns.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/25 px-4 py-7 text-center">
          <span className="grid size-9 place-items-center rounded-full bg-positive/10 text-positive">
            <CheckCircle2 className="size-4.5" strokeWidth={1.9} aria-hidden="true" />
          </span>
          <p className="text-[13px] leading-5 font-medium text-foreground">
            No missing values reported
          </p>
          <p className="max-w-xs text-[11.5px] leading-4 text-muted-foreground">
            All {formatNumber(summary.checked)} source columns are complete in the raw file.
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="h-9 text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Column
              </TableHead>
              <TableHead className="h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Missing values
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {summary.missingColumns.map((item) => (
              <TableRow key={item.column} className="border-border/80 hover:bg-muted/60">
                <TableCell className="py-2.5 text-[12.5px] leading-5 text-foreground">
                  {item.column}
                </TableCell>
                <TableCell className="tnum py-2.5 text-right text-[12.5px] leading-5 font-medium text-foreground">
                  {formatNumber(item.count)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Panel>
  )
}

function ReportProvenancePanel({
  report,
  datasetRows,
}: {
  report: DataQualityReport
  datasetRows: number
}) {
  const rowsMatch = datasetRows === report.rows_kept
  const mappingVerified = isFactoryMappingVerified(report)
  return (
    <Panel title="Report provenance">
      <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="min-w-0">
          <dt className="label-caps">Raw source file</dt>
          <dd className="mt-1 truncate text-[13px] leading-5 font-medium text-foreground">
            {baseFileName(report.input_file)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="label-caps">Generated report</dt>
          <dd className="mt-1 truncate text-[13px] leading-5 font-medium text-foreground">
            pipeline/data_quality_report.json
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="label-caps">Dashboard dataset</dt>
          <dd className="mt-1 flex flex-wrap items-center gap-2 text-[13px] leading-5 font-medium text-foreground">
            <span className="tnum">{formatNumber(datasetRows)} rows</span>
            <StatusBadge tone={rowsMatch ? 'positive' : 'warning'}>
              {rowsMatch ? 'Matches report' : 'Differs from report'}
            </StatusBadge>
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="label-caps">Factory mapping</dt>
          <dd className="mt-1 flex flex-wrap items-center gap-2 text-[13px] leading-5 font-medium text-foreground">
            <span className="tnum">
              {formatNumber(report.factory_mapping.products_with_factory_mapping)} order lines
            </span>
            <StatusBadge tone={mappingVerified ? 'positive' : 'warning'}>
              {mappingVerified ? 'Verified' : 'Unverified'}
            </StatusBadge>
          </dd>
        </div>
      </dl>
    </Panel>
  )
}

function QualityPageSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <span className="sr-only">Loading data quality report</span>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="panel p-5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-4 h-7 w-24" />
            <Skeleton className="mt-3 h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="panel p-5 xl:col-span-7">
          <Skeleton className="h-5 w-32" />
          <div className="mt-4 flex flex-col gap-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        </div>
        <div className="panel p-5 xl:col-span-5">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="mt-4 h-32 w-full" />
        </div>
      </div>
    </div>
  )
}

export function DataQualityPage() {
  const { meta } = useDashboardReady()
  const { report, error, isLoading, retry } = useQualityReport()

  if (isLoading) return <QualityPageSkeleton />

  if (error || !report) {
    return (
      <div className="panel p-5">
        <EmptyState
          icon={FileWarning}
          title="Data quality report unavailable"
          description={`${error?.message ?? 'The generated data quality report could not be loaded.'} No quality metrics are shown until a valid report file is available.`}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={retry}
              className="gap-1.5 border-border bg-card"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </Button>
          }
        />
      </div>
    )
  }

  const duplicateRows = duplicateRowIdCount(report)
  const retentionShare =
    report.rows_read > 0 ? (report.rows_kept / report.rows_read) * 100 : 0
  const removedShare = report.rows_read > 0 ? (report.rows_removed / report.rows_read) * 100 : 0

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Original records"
          value={formatNumber(report.rows_read)}
          icon={Database}
          badge={<StatusBadge tone="neutral">Raw source</StatusBadge>}
          hint="Rows read before cleaning"
        />
        <KpiCard
          label="Retained records"
          value={formatNumber(report.rows_kept)}
          icon={ShieldCheck}
          badge={<StatusBadge tone="positive">Cleaned</StatusBadge>}
          hint={`${formatPercent(retentionShare)} of raw records kept`}
        />
        <KpiCard
          label="Removed records"
          value={formatNumber(report.rows_removed)}
          icon={CircleMinus}
          badge={<StatusBadge tone={report.rows_removed > 0 ? 'warning' : 'neutral'}>Cleaning</StatusBadge>}
          hint={
            report.rows_removed === 0
              ? 'All source rows passed cleaning'
              : `${formatPercent(removedShare)} of raw records removed`
          }
        />
        <KpiCard
          label="Duplicate row IDs"
          value={formatNumber(duplicateRows)}
          icon={CopyX}
          badge={<StatusBadge tone="neutral">Raw source</StatusBadge>}
          hint={
            duplicateRows === 0
              ? 'No duplicate Row IDs in the source'
              : 'Later rows sharing a Row ID removed'
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <IssueDetailsPanel report={report} />
        <MissingValuesPanel report={report} />
      </div>

      <ReportProvenancePanel report={report} datasetRows={meta.rowCount} />
    </div>
  )
}

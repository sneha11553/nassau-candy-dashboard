export interface FactoryMappingInfo {
  total_known_products: number
  products_with_factory_mapping: number
  products_unmatched: number
  factories_with_coords: number
  mapping_status: string
}

export interface CleaningReason {
  count: number
  description?: string
}

export interface DataQualityReport {
  input_file: string
  rows_read: number
  rows_kept: number
  rows_removed: number
  units_imputed: number
  gp_mismatches_flagged: number
  unmatched_products_count: number
  unmatched_product_rows: number
  factory_mapping: FactoryMappingInfo
  cleaning_reasons: Record<string, CleaningReason>
  column_missing_original: Record<string, number | string>
  cleaning_decisions: Record<string, string>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

/** Rejects partial reports instead of letting missing fields render as zeros. */
export function parseQualityReport(input: unknown): DataQualityReport | null {
  if (!isRecord(input)) return null
  if (typeof input.input_file !== 'string') return null

  const countKeys = [
    'rows_read',
    'rows_kept',
    'rows_removed',
    'units_imputed',
    'gp_mismatches_flagged',
    'unmatched_products_count',
    'unmatched_product_rows',
  ] as const
  if (countKeys.some((key) => !isCount(input[key]))) return null

  const mapping = input.factory_mapping
  if (!isRecord(mapping)) return null
  const mappingCountKeys = [
    'total_known_products',
    'products_with_factory_mapping',
    'products_unmatched',
    'factories_with_coords',
  ] as const
  if (mappingCountKeys.some((key) => !isCount(mapping[key]))) return null
  if (typeof mapping.mapping_status !== 'string') return null

  if (!isRecord(input.column_missing_original)) return null
  for (const value of Object.values(input.column_missing_original)) {
    if (typeof value !== 'number' && typeof value !== 'string') return null
  }

  if (!isRecord(input.cleaning_reasons)) return null
  for (const value of Object.values(input.cleaning_reasons)) {
    if (!isRecord(value) || typeof value.count !== 'number') return null
  }

  if (!isRecord(input.cleaning_decisions)) return null
  for (const value of Object.values(input.cleaning_decisions)) {
    if (typeof value !== 'string') return null
  }

  return input as unknown as DataQualityReport
}

export function baseFileName(path: string): string {
  const parts = path.split(/[\\/]/)
  return parts[parts.length - 1] || path
}

export function duplicateRowIdCount(report: DataQualityReport): number {
  return report.cleaning_reasons['duplicate Row ID']?.count ?? 0
}

export interface ColumnMissingSummary {
  checked: number
  totalMissing: number
  missingColumns: { column: string; count: number }[]
  unavailableColumns: string[]
}

export function summarizeColumnMissing(report: DataQualityReport): ColumnMissingSummary {
  const entries = Object.entries(report.column_missing_original)
  const numeric = entries.filter(
    (entry): entry is [string, number] => typeof entry[1] === 'number',
  )
  return {
    checked: numeric.length,
    totalMissing: numeric.reduce((sum, [, count]) => sum + count, 0),
    missingColumns: numeric
      .filter(([, count]) => count > 0)
      .map(([column, count]) => ({ column, count }))
      .sort((a, b) => b.count - a.count || a.column.localeCompare(b.column)),
    unavailableColumns: entries
      .filter(([, value]) => typeof value !== 'number')
      .map(([column]) => column),
  }
}

export const UNASSIGNED_FACTORY = 'Unassigned'

export function isUnassignedFactory(name: string | null | undefined): boolean {
  return !name || name === UNASSIGNED_FACTORY
}

export type FactoryMappingStatus = 'verified' | 'unverified' | 'missing'

export const FACTORY_STATUS_LABELS: Record<FactoryMappingStatus, string> = {
  verified: 'Verified',
  unverified: 'Unverified',
  missing: 'Missing',
}

export const FACTORY_STATUS_TONES: Record<
  FactoryMappingStatus,
  'positive' | 'warning' | 'negative'
> = {
  verified: 'positive',
  unverified: 'warning',
  missing: 'negative',
}

/**
 * The cleaning pipeline records manual assumptions with a status such as
 * "assumed_per_PRODUCT_FACTORY_dict_not_verified_against_external_source".
 * Only an explicitly verified status may be shown as Verified.
 */
export function isFactoryMappingVerified(report: DataQualityReport | null): boolean {
  const status = report?.factory_mapping.mapping_status?.toLowerCase() ?? ''
  if (!status) return false
  if (/(not[_ -]?verified|unverified|assumed)/.test(status)) return false
  return /verified/.test(status)
}

export function factoryStatusForName(
  name: string | null | undefined,
  report: DataQualityReport | null,
): FactoryMappingStatus {
  if (isUnassignedFactory(name)) return 'missing'
  return isFactoryMappingVerified(report) ? 'verified' : 'unverified'
}

export interface FactoryMappingSummary {
  verified: number
  unverified: number
  missing: number
  total: number
  mappingVerified: boolean
  mappedOrderLines: number | null
  unmatchedProductRows: number | null
  factoriesWithCoords: number | null
}

export function summarizeFactoryMapping(
  products: { factory: string }[],
  report: DataQualityReport | null,
): FactoryMappingSummary {
  const total = products.length
  const mapped = products.filter((product) => !isUnassignedFactory(product.factory)).length
  const mappingVerified = isFactoryMappingVerified(report)
  const missing = report ? report.unmatched_products_count : total - mapped

  return {
    verified: mappingVerified ? mapped : 0,
    unverified: mappingVerified ? 0 : mapped,
    missing,
    total,
    mappingVerified,
    mappedOrderLines: report?.factory_mapping.products_with_factory_mapping ?? null,
    unmatchedProductRows: report?.unmatched_product_rows ?? null,
    factoriesWithCoords: report?.factory_mapping.factories_with_coords ?? null,
  }
}

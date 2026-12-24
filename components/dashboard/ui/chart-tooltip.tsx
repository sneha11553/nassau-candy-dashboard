import type { ReactNode } from 'react'

export interface TooltipRow {
  label: ReactNode
  value: ReactNode
  color?: string
  muted?: boolean
}

export function TooltipFrame({
  title,
  rows,
  footnote,
}: {
  title?: ReactNode
  rows: TooltipRow[]
  footnote?: ReactNode
}) {
  if (!rows.length) return null
  return (
    <div className="shadow-pop min-w-[170px] rounded-lg border border-border bg-popover px-3 py-2.5 text-xs">
      {title != null && (
        <div className="mb-1.5 text-[12px] leading-4 font-semibold text-foreground">{title}</div>
      )}
      <div className="flex flex-col gap-1">
        {rows.map((row, index) => (
          <div key={index} className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              {row.color && (
                <span
                  className="size-2 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: row.color }}
                />
              )}
              {row.label}
            </span>
            <span
              className={
                row.muted ? 'tnum text-muted-foreground' : 'tnum font-medium text-foreground'
              }
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>
      {footnote && (
        <div className="mt-1.5 border-t border-border pt-1.5 text-[11px] leading-4 text-muted-foreground">
          {footnote}
        </div>
      )}
    </div>
  )
}

export function toNumber(value: unknown): number {
  if (Array.isArray(value)) return Number(value[0])
  return Number(value)
}

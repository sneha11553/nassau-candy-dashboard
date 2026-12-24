import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface PanelProps extends Omit<ComponentProps<'section'>, 'title'> {
  title?: ReactNode
  description?: ReactNode
  action?: ReactNode
  footer?: ReactNode
  bodyClassName?: string
  titleId?: string
}

export function Panel({
  title,
  description,
  action,
  footer,
  className,
  bodyClassName,
  children,
  titleId,
  ...props
}: PanelProps) {
  const hasHeader = Boolean(title || description || action)
  return (
    <section
      aria-labelledby={titleId}
      className={cn('panel flex min-w-0 flex-col', className)}
      {...props}
    >
      {hasHeader && (
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pt-4 pb-3">
          <div className="min-w-0">
            {title && (
              <h2
                id={titleId}
                className="text-[14px] leading-5 font-semibold tracking-[-0.01em] text-foreground"
              >
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-0.5 max-w-prose text-xs leading-5 text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </div>
      )}
      <div className={cn('min-w-0 flex-1', hasHeader ? 'px-5 pb-5' : 'p-5', bodyClassName)}>
        {children}
      </div>
      {footer && (
        <div className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
          {footer}
        </div>
      )}
    </section>
  )
}

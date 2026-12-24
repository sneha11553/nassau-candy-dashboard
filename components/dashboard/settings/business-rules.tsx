import { Panel } from '../ui/panel'
import { StatusBadge } from '../ui/status-badge'

interface BusinessRule {
  id: string
  name: string
  threshold: string
  calculation: string
  interpretation: string
  reason: string
}

const BUSINESS_RULES: BusinessRule[] = [
  {
    id: 'regional-dependency',
    name: 'Regional Dependency',
    threshold: '30% of revenue or gross profit share from a single region.',
    calculation:
      'Region sales ÷ total sales and region gross profit ÷ total gross profit, × 100. Flagged when either share is above 30%.',
    interpretation:
      'Revenue or profit is treated as over-dependent on one region when either share exceeds the threshold.',
    reason: 'Surfaces material regional concentration that warrants a flag in this dataset.',
  },
  {
    id: 'state-dependency',
    name: 'State Dependency',
    threshold: '10% of revenue or gross profit share from a single state or province.',
    calculation:
      'State sales ÷ total sales and state gross profit ÷ total gross profit, × 100. Flagged when either share is above 10%.',
    interpretation:
      'A single state or province above the limit is treated as over-dependent, because a finer geography carries a lower share limit.',
    reason: 'Catches state-level concentration that a 30% region check would hide.',
  },
  {
    id: 'cost-heavy',
    name: 'Cost-Heavy Classification',
    threshold: 'Top 25% of product cost ratios — 75th percentile.',
    calculation:
      'Cost ratio = cost ÷ sales for each product. The threshold is the 75th percentile of those ratios across products; cost-heavy when a product is at or above it.',
    interpretation:
      'Products in the top quartile are the most cost-intensive relative to revenue. Those also below median margin become Cost Renegotiation candidates.',
    reason: 'A relative, data-driven cut that adapts to the product mix instead of a fixed ratio.',
  },
]

const OTHER_METHODOLOGY = [
  'Gross margin',
  'Prior-period comparison',
  'Product segments',
  'Cost-heavy products',
  'Recommended actions',
  'Division imbalance',
  'Geographic dependency',
  'Pareto concentration',
  'What-if simulator',
  'Margin gap',
]

export function BusinessRulesMethodology() {
  return (
    <Panel
      title="Business rules & methodology"
      description="Project-defined analytical thresholds, not universal industry standards."
      action={<StatusBadge tone="brand">Project-defined</StatusBadge>}
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {BUSINESS_RULES.map((rule) => (
          <article
            key={rule.id}
            className="flex flex-col rounded-lg border border-border bg-background/60 p-4"
          >
            <h3 className="text-[13px] leading-5 font-semibold text-foreground">
              {rule.name}
            </h3>
            <dl className="mt-3 flex flex-col gap-2.5">
              <div>
                <dt className="label-caps">Threshold</dt>
                <dd className="mt-0.5 text-[12px] leading-5 font-medium text-foreground">
                  {rule.threshold}
                </dd>
              </div>
              <div>
                <dt className="label-caps">Calculation method</dt>
                <dd className="mt-0.5 text-[12px] leading-5 text-muted-foreground">
                  {rule.calculation}
                </dd>
              </div>
              <div>
                <dt className="label-caps">Interpretation</dt>
                <dd className="mt-0.5 text-[12px] leading-5 text-muted-foreground">
                  {rule.interpretation}
                </dd>
              </div>
              <div>
                <dt className="label-caps">Reason for selection</dt>
                <dd className="mt-0.5 text-[12px] leading-5 text-muted-foreground">
                  {rule.reason}
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      <div className="mt-4 border-t border-border pt-3.5">
        <div className="label-caps">Other methodology topics</div>
        <ul className="mt-2 grid grid-cols-1 gap-x-8 gap-y-1.5 sm:grid-cols-2 xl:grid-cols-3">
          {OTHER_METHODOLOGY.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2 text-[12px] leading-5 text-muted-foreground"
            >
              <span className="size-1 shrink-0 rounded-full bg-primary/60" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}

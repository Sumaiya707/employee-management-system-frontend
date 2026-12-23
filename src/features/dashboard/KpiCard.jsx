// Shared KPI card for all four dashboards: a small icon, a big value and a
// short hint. Light mode uses the dashboard's semantic tints; dark mode keeps
// the existing dark card and icon-tone styles.
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

// Meaning-based luxury surfaces in light mode: muted sage = healthy/positive,
// antique parchment = pending or needs attention, muted celadon = workforce/
// attendance/team, warm stone = neutral, smoked clay = critical negative.
const SURFACES = {
  sage: 'border-[#A1B39A] bg-[#C4D0BC] dark:border-border/90 dark:bg-card',
  amber: 'border-[#C0A576] bg-[#E0CEAC] dark:border-border/90 dark:bg-card',
  glacier: 'border-[#9CB0AA] bg-[#C3D1CC] dark:border-border/90 dark:bg-card',
  stone: 'border-[#C0B29E] bg-[#DDD3C2] dark:border-border/90 dark:bg-card',
  earth: 'border-[#C1A594] bg-[#DCC7BA] dark:border-border/90 dark:bg-card',
}

const ICON_TINTS = {
  sage: 'bg-[#A7BA9F] text-[#224634]',
  amber: 'bg-[#D3B882] text-[#5B4114]',
  glacier: 'bg-[#9BB1AC] text-[#134245]',
  stone: 'bg-[#CEC1AC] text-[#564A37]',
  earth: 'bg-[#CEB09E] text-[#663524]',
}

//   surface       sage | amber | glacier | stone | earth (light mode)
//   warningIcon   true keeps the warning icon ink in light mode
export function KpiCard({ title, value, hint, icon: Icon, surface = 'stone', warningIcon = false }) {
  return (
    <Card className={cn('flex h-full min-w-0 flex-col p-5', SURFACES[surface])}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-small font-medium text-muted-foreground">{title}</p>
        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-lg',
            ICON_TINTS[surface],
            warningIcon ? 'dark:bg-warning-soft dark:text-warning' : 'dark:bg-accent-soft dark:text-accent-soft-foreground',
          )}
          aria-hidden="true"
        >
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 font-display text-2xl leading-none font-semibold tracking-[-0.02em] text-foreground tabular-nums">{value}</p>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p>
    </Card>
  )
}

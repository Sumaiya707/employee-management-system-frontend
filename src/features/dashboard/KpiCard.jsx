// Shared KPI card for all four dashboards: a small icon, a big value and a
// short hint. Light mode uses the dashboard's semantic tints; dark mode keeps
// the existing dark card and icon-tone styles.
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

// Meaning-based soft surfaces in light mode: muted sage = healthy/positive,
// champagne = pending or needs attention, glacier = workforce/attendance/team,
// warm stone = neutral, earthy clay = critical negative. Dark mode keeps the
// existing dark card and icon-tone styles.
const SURFACES = {
  sage: 'border-[#c6d8c9] bg-[#e4ede5] dark:border-border/90 dark:bg-card',
  amber: 'border-[#dfcda8] bg-[#f3ead7] dark:border-border/90 dark:bg-card',
  glacier: 'border-[#bfd3d7] bg-[#e1eaec] dark:border-border/90 dark:bg-card',
  stone: 'border-[#d6cebd] bg-[#ede8dc] dark:border-border/90 dark:bg-card',
  earth: 'border-[#dcc2b4] bg-[#f2e3dc] dark:border-border/90 dark:bg-card',
}

const ICON_TINTS = {
  sage: 'bg-[#cfe1d2] text-[#1f5a43]',
  amber: 'bg-[#eaddbf] text-[#6b4d12]',
  glacier: 'bg-[#cddfe3] text-[#1b5660]',
  stone: 'bg-[#ddd5c4] text-[#44564f]',
  earth: 'bg-[#e8d1c5] text-[#743a2a]',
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

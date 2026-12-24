// Shared KPI card for all four dashboards: a small icon, a big value and a
// short hint. Light mode uses the bold dashboard surfaces; dark mode keeps the
// existing dark card and icon-tone styles.
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

// Meaning-based surfaces in light mode. Each surface carries its own readable
// text and icon colours; dark mode falls back to the existing dark card styles.
//   sage    deep forest green  = healthy / positive
//   amber   antique gold       = pending / warning
//   glacier district black     = workforce / attendance / team
//   stone   warm white         = neutral
//   earth   deep oxblood       = critical negative
//   signal  signal lime        = needs attention / key indicator
const SURFACES = {
  sage: {
    card: 'border-[#003B2F] bg-[#004D3D] dark:border-border/90 dark:bg-card',
    title: 'text-[#F4F4F1]/80 dark:text-muted-foreground',
    value: 'text-[#F4F4F1] dark:text-foreground',
    hint: 'text-[#F4F4F1]/80 dark:text-muted-foreground',
    icon: 'bg-[#C2FF3D] text-[#050505]',
  },
  amber: {
    card: 'border-[#C9A13D] bg-[#E8C46A] dark:border-border/90 dark:bg-card',
    title: 'text-[#050505]/75 dark:text-muted-foreground',
    value: 'text-[#050505] dark:text-foreground',
    hint: 'text-[#050505]/75 dark:text-muted-foreground',
    icon: 'bg-[#050505] text-[#C2FF3D]',
  },
  glacier: {
    card: 'border-[#050505] bg-[#050505] dark:border-border/90 dark:bg-card',
    title: 'text-[#F4F4F1]/80 dark:text-muted-foreground',
    value: 'text-[#C2FF3D] dark:text-foreground',
    hint: 'text-[#F4F4F1]/75 dark:text-muted-foreground',
    icon: 'bg-[#F4F4F1] text-[#050505]',
  },
  stone: {
    card: 'border-[#D2D3CD] bg-[#FFFFFF] dark:border-border/90 dark:bg-card',
    title: 'text-[#55585D] dark:text-muted-foreground',
    value: 'text-[#050505] dark:text-foreground',
    hint: 'text-[#55585D] dark:text-muted-foreground',
    icon: 'bg-[#EAEBE6] text-[#050505]',
  },
  earth: {
    card: 'border-[#6E2118] bg-[#8A2A1F] dark:border-border/90 dark:bg-card',
    title: 'text-[#F4F4F1]/80 dark:text-muted-foreground',
    value: 'text-[#F4F4F1] dark:text-foreground',
    hint: 'text-[#F4F4F1]/80 dark:text-muted-foreground',
    icon: 'bg-[#E8C46A] text-[#050505]',
  },
  signal: {
    card: 'border-[#A3D823] bg-[#C2FF3D] dark:border-border/90 dark:bg-card',
    title: 'text-[#050505]/75 dark:text-muted-foreground',
    value: 'text-[#050505] dark:text-foreground',
    hint: 'text-[#050505]/75 dark:text-muted-foreground',
    icon: 'bg-[#050505] text-[#C2FF3D]',
  },
}

//   surface       sage | amber | glacier | stone | earth | signal (light mode)
//   warningIcon   true keeps the warning icon ink in dark mode
export function KpiCard({ title, value, hint, icon: Icon, surface = 'stone', warningIcon = false }) {
  const tone = SURFACES[surface] || SURFACES.stone
  return (
    <Card className={cn('flex h-full min-w-0 flex-col p-5', tone.card)}>
      <div className="flex items-start justify-between gap-3">
        <p className={cn('text-small font-medium', tone.title)}>{title}</p>
        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-lg',
            tone.icon,
            warningIcon ? 'dark:bg-warning-soft dark:text-warning' : 'dark:bg-accent-soft dark:text-accent-soft-foreground',
          )}
          aria-hidden="true"
        >
          <Icon className="size-4" />
        </span>
      </div>
      <p className={cn('mt-3 font-display text-2xl leading-none font-semibold tracking-[-0.02em] tabular-nums', tone.value)}>{value}</p>
      <p className={cn('mt-2 text-xs leading-relaxed', tone.hint)}>{hint}</p>
    </Card>
  )
}

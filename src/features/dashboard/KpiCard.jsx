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
    card: 'border-[#003b2f] bg-[#004b3b] dark:border-border/90 dark:bg-card',
    title: 'text-[#f4f4f1]/80 dark:text-muted-foreground',
    value: 'text-[#f4f4f1] dark:text-foreground',
    hint: 'text-[#f4f4f1]/80 dark:text-muted-foreground',
    icon: 'bg-[#c2ff36] text-[#050606]',
  },
  amber: {
    card: 'border-[#c9a13d] bg-[#e8c46a] dark:border-border/90 dark:bg-card',
    title: 'text-[#050606]/75 dark:text-muted-foreground',
    value: 'text-[#050606] dark:text-foreground',
    hint: 'text-[#050606]/75 dark:text-muted-foreground',
    icon: 'bg-[#050606] text-[#c2ff36]',
  },
  glacier: {
    card: 'border-[#050606] bg-[#050606] dark:border-border/90 dark:bg-card',
    title: 'text-[#f4f4f1]/80 dark:text-muted-foreground',
    value: 'text-[#c2ff36] dark:text-foreground',
    hint: 'text-[#f4f4f1]/75 dark:text-muted-foreground',
    icon: 'bg-[#f4f4f1] text-[#050606]',
  },
  stone: {
    card: 'border-[#bfc0ba] bg-[#fdfdfb] dark:border-border/90 dark:bg-card',
    title: 'text-[#565a5f] dark:text-muted-foreground',
    value: 'text-[#050606] dark:text-foreground',
    hint: 'text-[#565a5f] dark:text-muted-foreground',
    icon: 'bg-[#eceae5] text-[#050606]',
  },
  earth: {
    card: 'border-[#6e2118] bg-[#8a2a1f] dark:border-border/90 dark:bg-card',
    title: 'text-[#f4f4f1]/80 dark:text-muted-foreground',
    value: 'text-[#f4f4f1] dark:text-foreground',
    hint: 'text-[#f4f4f1]/80 dark:text-muted-foreground',
    icon: 'bg-[#e8c46a] text-[#050606]',
  },
  signal: {
    card: 'border-[#a3d823] bg-[#c2ff36] dark:border-border/90 dark:bg-card',
    title: 'text-[#050606]/75 dark:text-muted-foreground',
    value: 'text-[#050606] dark:text-foreground',
    hint: 'text-[#050606]/75 dark:text-muted-foreground',
    icon: 'bg-[#050606] text-[#c2ff36]',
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

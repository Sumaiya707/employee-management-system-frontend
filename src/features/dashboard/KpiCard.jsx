// Shared KPI card for all four dashboards: a small icon, a big value and a
// short hint. Light mode uses the bold dashboard surfaces; dark mode keeps the
// per-surface colour identity in deeper, calmer tones.
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

// Meaning-based surfaces. Each surface carries its own readable text and icon
// colours in both themes.
//   sage    deep forest green  = healthy / positive
//   amber   antique gold       = pending / warning
//   glacier district black     = workforce / attendance / team
//   stone   warm white         = neutral
//   earth   deep oxblood       = critical negative
//   signal  signal lime        = needs attention / key indicator
const SURFACES = {
  sage: {
    card: 'border-[#003B2F] bg-[#004D3D] dark:border-[#1f5644] dark:bg-[#123a2f]',
    title: 'text-[#F4F4F1]/80 dark:text-[#bcd6c9]',
    value: 'text-[#F4F4F1] dark:text-[#f4f1e8]',
    hint: 'text-[#F4F4F1]/80 dark:text-[#a8c4b5]',
    icon: 'bg-[#C2FF3D] text-[#050505] dark:bg-[#b6df74] dark:text-[#06120f]',
  },
  amber: {
    card: 'border-[#C9A13D] bg-[#E8C46A] dark:border-[#5a4a25] dark:bg-[#2b2416]',
    title: 'text-[#050505]/75 dark:text-[#d4bd8a]',
    value: 'text-[#050505] dark:text-[#ecd49a]',
    hint: 'text-[#050505]/75 dark:text-[#c2aa7a]',
    icon: 'bg-[#050505] text-[#C2FF3D] dark:bg-[#d9b56d] dark:text-[#1a1408]',
  },
  glacier: {
    card: 'border-[#050505] bg-[#050505] dark:border-[#263e35] dark:bg-[#0b1612]',
    title: 'text-[#F4F4F1]/80 dark:text-[#a9c0b4]',
    value: 'text-[#C2FF3D] dark:text-[#b6df74]',
    hint: 'text-[#F4F4F1]/75 dark:text-[#94ad9f]',
    icon: 'bg-[#F4F4F1] text-[#050505] dark:bg-[#e9e5d8] dark:text-[#06120f]',
  },
  stone: {
    card: 'border-[#D2D3CD] bg-[#FFFFFF] dark:border-border dark:bg-card',
    title: 'text-[#55585D] dark:text-muted-foreground',
    value: 'text-[#050505] dark:text-foreground',
    hint: 'text-[#55585D] dark:text-muted-foreground',
    icon: 'bg-[#EAEBE6] text-[#050505] dark:bg-muted dark:text-foreground',
  },
  earth: {
    card: 'border-[#6E2118] bg-[#8A2A1F] dark:border-[#5c332a] dark:bg-[#2f1b17]',
    title: 'text-[#F4F4F1]/80 dark:text-[#d8b4a8]',
    value: 'text-[#F4F4F1] dark:text-[#f4f1e8]',
    hint: 'text-[#F4F4F1]/80 dark:text-[#c9a69b]',
    icon: 'bg-[#E8C46A] text-[#050505] dark:bg-[#d9b56d] dark:text-[#1a1408]',
  },
  signal: {
    card: 'border-[#A3D823] bg-[#C2FF3D] dark:border-[#85a34c] dark:bg-[#9fbf62]',
    title: 'text-[#050505]/75 dark:text-[#10200c]/75',
    value: 'text-[#050505] dark:text-[#10200c]',
    hint: 'text-[#050505]/75 dark:text-[#10200c]/75',
    icon: 'bg-[#050505] text-[#C2FF3D] dark:bg-[#10200c] dark:text-[#b6df74]',
  },
}

//   surface       sage | amber | glacier | stone | earth | signal
export function KpiCard({ title, value, hint, icon: Icon, surface = 'stone' }) {
  const tone = SURFACES[surface] || SURFACES.stone
  return (
    <Card className={cn('flex h-full min-w-0 flex-col p-5', tone.card)}>
      <div className="flex items-start justify-between gap-3">
        <p className={cn('text-small font-medium', tone.title)}>{title}</p>
        <span
          className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', tone.icon)}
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

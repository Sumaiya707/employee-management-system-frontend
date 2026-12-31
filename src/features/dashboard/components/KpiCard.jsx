// Main purpose: Renders a reusable KPI card with a coloured surface.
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
    card: 'border-[#003B2F] bg-[#004D3D] dark:border-[#2c6b56] dark:bg-[#17503f]',
    title: 'text-[#F4F4F1]/80 dark:text-[#cfe6da]',
    value: 'text-[#F4F4F1] dark:text-[#fbf7ec]',
    hint: 'text-[#F4F4F1]/80 dark:text-[#bcd8c9]',
    icon: 'bg-[#C2FF3D] text-[#050505] dark:bg-[#c2ec74] dark:text-[#0c1f10]',
  },
  amber: {
    card: 'border-[#C9A13D] bg-[#E8C46A] dark:border-[#8a6b2f] dark:bg-[#3d2f14]',
    title: 'text-[#050505]/75 dark:text-[#ecd3a1]',
    value: 'text-[#050505] dark:text-[#fbe4b4]',
    hint: 'text-[#050505]/75 dark:text-[#d9c08c]',
    icon: 'bg-[#050505] text-[#C2FF3D] dark:bg-[#ecc47a] dark:text-[#241a08]',
  },
  glacier: {
    card: 'border-[#050505] bg-[#050505] dark:border-[#3c6353] dark:bg-[#0c1a15]',
    title: 'text-[#F4F4F1]/80 dark:text-[#bcd3c7]',
    value: 'text-[#C2FF3D] dark:text-[#c2ec74]',
    hint: 'text-[#F4F4F1]/75 dark:text-[#a6c0b3]',
    icon: 'bg-[#F4F4F1] text-[#050505] dark:bg-[#f1ecdf] dark:text-[#0a1c14]',
  },
  stone: {
    card: 'border-[#D2D3CD] bg-[#FFFFFF] dark:border-border dark:bg-card',
    title: 'text-[#55585D] dark:text-muted-foreground',
    value: 'text-[#050505] dark:text-foreground',
    hint: 'text-[#55585D] dark:text-muted-foreground',
    icon: 'bg-[#EAEBE6] text-[#050505] dark:bg-muted dark:text-foreground',
  },
  earth: {
    card: 'border-[#6E2118] bg-[#8A2A1F] dark:border-[#7a463b] dark:bg-[#43241d]',
    title: 'text-[#F4F4F1]/80 dark:text-[#eac3b8]',
    value: 'text-[#F4F4F1] dark:text-[#fbf3e8]',
    hint: 'text-[#F4F4F1]/80 dark:text-[#d8b3a7]',
    icon: 'bg-[#E8C46A] text-[#050505] dark:bg-[#ecc47a] dark:text-[#241a08]',
  },
  signal: {
    card: 'border-[#A3D823] bg-[#C2FF3D] dark:border-[#9fbe5c] dark:bg-[#b4d271]',
    title: 'text-[#050505]/75 dark:text-[#243a16]',
    value: 'text-[#050505] dark:text-[#10200c]',
    hint: 'text-[#050505]/75 dark:text-[#243a16]',
    icon: 'bg-[#050505] text-[#C2FF3D] dark:bg-[#10200c] dark:text-[#c2ec74]',
  },
}

//   surface       sage | amber | glacier | stone | earth | signal
// কার্ডের শিরোনাম, মূল মান ও ছোট হিন্ট একসাথে দেখায়।
export function KpiCard({ title, value, hint, icon: Icon, surface = 'stone' }) {
  // Fall back to the neutral surface when the name is unknown.
  // নাম অজানা হলে neutral stone surface ব্যবহার হয়।
  const tone = SURFACES[surface] || SURFACES.stone
  // Render the card using the selected surface colours.
  // শিরোনাম, আইকন, মূল মান ও হিন্ট একই কার্ডে রাখা হয়।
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

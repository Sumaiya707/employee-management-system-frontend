// Shared section building blocks, so every page divides its content the same way
// and every section title looks the same.
//
//   SectionCard  a titled card: title, optional description, count badge and action
//                (title style: CardTitle, 15px semibold)
//   Section      one titled part INSIDE a card or a dialog, separated from the part
//                above it by a thin line (title style: 14px semibold)
//
// Colours come only from the theme (src/index.css), so light and dark mode both work.
import { useId } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

// A small rounded number next to a section title, e.g. how many requests wait.
// Shown only when the number is above 0.
function CountBadge({ count }) {
  if (!count) {
    return null
  }
  return (
    <span className="rounded-full bg-highlight-soft px-2.5 py-0.5 text-xs font-bold text-highlight-foreground tabular-nums ring-1 ring-highlight/35 ring-inset">{count}</span>
  )
}

// Tinted inner surfaces for the luxury light dashboard: deep muted sage,
// antique parchment, celadon, warm stone and smoked clay. Every tone keeps
// the existing card body in dark mode (transparent, no shadow).
const BODY_TONES = {
  sage: 'rounded-b-xl bg-[#C4D0BC] shadow-[inset_0_1px_0_#A1B39A] dark:bg-transparent dark:shadow-none',
  amber: 'rounded-b-xl bg-[#E0CEAC] shadow-[inset_0_1px_0_#C0A576] dark:bg-transparent dark:shadow-none',
  glacier: 'rounded-b-xl bg-[#C3D1CC] shadow-[inset_0_1px_0_#9CB0AA] dark:bg-transparent dark:shadow-none',
  stone: 'rounded-b-xl bg-[#DDD3C2] shadow-[inset_0_1px_0_#C0B29E] dark:bg-transparent dark:shadow-none',
  earth: 'rounded-b-xl bg-[#DCC7BA] shadow-[inset_0_1px_0_#C1A594] dark:bg-transparent dark:shadow-none',
}

//   title        the section title
//   description  optional short line under the title
//   count        optional number shown as a badge next to the title (sections that need action)
//   action       optional button or link on the right of the title
//   tone         optional light-mode body tint: sage, amber, glacier, stone or earth
export function SectionCard({ title, description, action, count, tone, children }) {
  return (
    <Card className="flex min-w-0 flex-1 flex-col">
      <CardHeader>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CardTitle>{title}</CardTitle>
            <CountBadge count={count} />
          </div>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
        {/* ml-auto keeps the action on the right, also when a long title pushes it onto its own line. */}
        {action ? <div className="ml-auto">{action}</div> : null}
      </CardHeader>
      <CardContent className={cn('flex-1', tone && BODY_TONES[tone])}>{children}</CardContent>
    </Card>
  )
}

//   title         the section title
//   headingLevel  "h3" (default) or "h2". Use "h2" when no card or dialog title is above it.
//   inset         true inside a card without its own padding: adds the card's side padding
//   sideTitle     true: the title on the left and the content on the right (from 768px)
export function Section({ title, headingLevel = 'h3', inset = false, sideTitle = false, children }) {
  // A unique id links the section to its title, so screen readers announce it.
  const titleId = useId()
  const Heading = headingLevel

  let spacing = 'py-4 first:pt-0'
  if (inset) {
    spacing = 'px-4 py-5 sm:px-5'
  }

  return (
    <section aria-labelledby={titleId} className={cn('border-t border-border/80 first:border-t-0', spacing, sideTitle && 'grid gap-4 md:grid-cols-[150px_1fr]')}>
      <Heading id={titleId} className={cn('font-display text-[15px] font-semibold tracking-[-0.01em] text-foreground', !sideTitle && 'mb-3')}>
        {title}
      </Heading>
      {children}
    </section>
  )
}

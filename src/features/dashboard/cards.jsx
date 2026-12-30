// Main purpose: Provides shared dashboard cards, layout helpers and links.
// Dashboard building blocks, shared by all four dashboards so they look alike:
//   SectionCard       a titled section, with an optional count badge and action
//                     (now in src/components/Section.jsx, shared with other pages;
//                     passed on from here so the dashboard files keep their imports)
//   DashboardColumns  the page layout: a wide main column and a narrow side column
//   ViewAllLink       the small "View all" link used in section headers
//   FocusCard         the one section that needs the user most, in antique gold
import { ArrowRightIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { SectionCard } from '@/components/Section'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

// Re-export the shared section card for dashboard imports.
export { SectionCard } 

// The section that needs the user most (for example "Waiting for your decision").
// Laid out like SectionCard, but in antique gold with a district-black edge,
// so it stands out from the clean warm-white sections. Dark mode keeps the
// existing warning tint. Use it once per dashboard, first in the main column.
// Same props as SectionCard: title, description, count, action, children.
export function FocusCard({ title, description, count, action, children }) {
  return (
    <Card className="relative flex min-w-0 flex-col overflow-hidden border-[#C9A13D] bg-[#E8C46A] dark:border-[#8a6b2f] dark:bg-[#3d2f14]">
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[#050505] dark:bg-[#ecc47a]" />
      <CardHeader>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CardTitle>{title}</CardTitle>
            {/* How many things wait, shown only when above 0. */}
            {count ? (
              <span className="rounded-full bg-[#050505] px-2 py-0.5 text-xs font-semibold text-[#C2FF3D] tabular-nums dark:bg-[#4a3814] dark:text-[#f8e0a8]">{count}</span>
            ) : null}
          </div>
          {description ? <p className="mt-1 text-small text-[#050505]/75 dark:text-[#d9c08c]">{description}</p> : null}
        </div>
        {action ? <div className="ml-auto">{action}</div> : null}
      </CardHeader>
      <CardContent className="flex-1">{children}</CardContent>
    </Card>
  )
}

// The page layout under the header. On large screens (1024px and up):
//
//   ┌──────── main (2/3) ────────┬─ sideTop (1/3) ─┐
//   │                            ├─ side ──────────┤
//   └────────────────────────────┴─────────────────┘
//
// On smaller screens everything is one column, in this order: sideTop, main, side.
// So "My day" (clock in / out), given as sideTop, comes first on a phone.
// main, sideTop and side may each hold several sections; sideTop and side are optional.
export function DashboardColumns({ main, sideTop, side }) {
  // Without sideTop, the side column starts at the top, next to main.
  let sideClass = 'flex min-w-0 flex-col gap-5 lg:col-start-3 lg:row-span-2 lg:row-start-1'
  if (sideTop) {
    sideClass = 'flex min-w-0 flex-col gap-5 lg:col-start-3 lg:row-start-2'
  }
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3 lg:grid-rows-[auto_1fr]">
      {sideTop ? <div className="flex min-w-0 flex-col gap-5 lg:col-start-3 lg:row-start-1">{sideTop}</div> : null}
      <div className="flex min-w-0 flex-col gap-5 lg:col-span-2 lg:col-start-1 lg:row-span-2 lg:row-start-1">{main}</div>
      {side ? <div className={sideClass}>{side}</div> : null}
    </div>
  )
}

// Small link button placed in section headers.
export function ViewAllLink({ to, children = 'View all' }) {
  return (
    <Button asChild variant="ghost" size="sm" className="-mt-1.5 -mr-2 text-muted-foreground">
      <Link to={to}>
        {children}
        <ArrowRightIcon aria-hidden="true" />
      </Link>
    </Button>
  )
}

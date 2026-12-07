// Dashboard building blocks: numbers (StatItem), a row of numbers in one card
// (StatStrip), a single number card (StatTile), titled section boxes and the
// small "View all" link used in section headers.
import { ArrowRightIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

// One number: a small soft icon, the label, the number and a short hint.
// With "to" the whole item is a link (e.g. "Clocked in" opens Attendance).
export function StatItem({ label, value, hint, icon: Icon, to, className }) {
  const body = (
    <>
      <div className="flex items-center gap-2">
        {Icon ? (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-soft-foreground">
            <Icon className="size-3.5" aria-hidden="true" />
          </span>
        ) : null}
        <p className="text-[13px] text-muted-foreground">{label}</p>
      </div>
      <p className="mt-3 text-[28px] leading-none font-semibold tracking-tight tabular-nums">{value}</p>
      {hint ? <p className="mt-2 text-xs text-muted-foreground">{hint}</p> : null}
    </>
  )
  if (to) {
    return (
      <Link
        to={to}
        className={cn('block bg-card p-5 transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset', className)}
      >
        {body}
      </Link>
    )
  }
  return <div className={cn('bg-card p-5', className)}>{body}</div>
}

// Several numbers side by side in ONE card, split by thin lines.
// The lines come from "gap-px" on a border-coloured grid behind the items.
// gridClassName sets the columns, e.g. "grid-cols-2 xl:grid-cols-4".
export function StatStrip({ title, description, gridClassName, children }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-4">
        <div>
          <CardTitle>{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
      </CardHeader>
      <div className={cn('grid gap-px border-t bg-border', gridClassName)}>{children}</div>
    </Card>
  )
}

// A single number in its own small card (used beside the department chart).
export function StatTile(props) {
  return (
    <Card className="overflow-hidden">
      <StatItem {...props} />
    </Card>
  )
}

export function SectionCard({ title, description, action, children, className, contentClassName }) {
  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
        {action}
      </CardHeader>
      <CardContent className={cn('flex-1', contentClassName)}>{children}</CardContent>
    </Card>
  )
}

export function ViewAllLink({ to, children = 'View all' }) {
  return (
    <Button asChild variant="ghost" size="sm" className="-mr-2 text-muted-foreground">
      <Link to={to}>
        {children}
        <ArrowRightIcon aria-hidden="true" />
      </Link>
    </Button>
  )
}

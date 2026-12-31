
// Main purpose: চারটি Dashboard-এর জন্য shared cards, layout এবং links provide করে।
// Common components use করে সব Dashboard-এর design ও structure consistent রাখে।

import { ArrowRightIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { SectionCard } from '@/components/Section'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

// SectionCard shared component থেকে এনে Dashboard-এর অন্য files-এ ব্যবহার করার সুযোগ দেয়।
export { SectionCard }

// Important dashboard section highlight করে দেখায়।
// Example: Waiting for your decision section.
export function FocusCard({ title, description, count, action, children }) {
  return (
    <Card className="relative flex min-w-0 flex-col overflow-hidden border-[#C9A13D] bg-[#E8C46A] dark:border-[#8a6b2f] dark:bg-[#3d2f14]">
      {/* Card-এর left side-এ highlight border দেখায়। */}
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[#050505] dark:bg-[#ecc47a]" />

      <CardHeader>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CardTitle>{title}</CardTitle>

            {/* Count থাকলে এবং 0-এর বেশি হলে badge দেখায়। */}
            {count ? (
              <span className="rounded-full bg-[#050505] px-2 py-0.5 text-xs font-semibold text-[#C2FF3D] tabular-nums dark:bg-[#4a3814] dark:text-[#f8e0a8]">
                {count}
              </span>
            ) : null}
          </div>

          {/* Description দেওয়া থাকলে title-এর নিচে দেখায়। */}
          {description ? (
            <p className="mt-1 text-small text-[#050505]/75 dark:text-[#d9c08c]">
              {description}
            </p>
          ) : null}
        </div>

        {/* Action দেওয়া থাকলে header-এর right side-এ দেখায়। */}
        {action ? <div className="ml-auto">{action}</div> : null}
      </CardHeader>

      {/* Component-এর ভিতরে পাঠানো main content দেখায়। */}
      <CardContent className="flex-1">{children}</CardContent>
    </Card>
  )
}

// Dashboard-এর sections main column এবং side column-এ arrange করে।
// Mobile-এ একটার নিচে একটা এবং large screen-এ 3-column grid ব্যবহার করে।
export function DashboardColumns({ main, sideTop, side }) {
  // sideTop না থাকলে side content main column-এর পাশে উপরে শুরু হয়।
  let sideClass = 'flex min-w-0 flex-col gap-5 lg:col-start-3 lg:row-span-2 lg:row-start-1'

  // sideTop থাকলে remaining side content second row থেকে শুরু হয়।
  if (sideTop) {
    sideClass = 'flex min-w-0 flex-col gap-5 lg:col-start-3 lg:row-start-2'
  }

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3 lg:grid-rows-[auto_1fr]">

      {/* Optional sideTop content grid-এর top-right position-এ দেখায়। */}
      {sideTop ? (
        <div className="flex min-w-0 flex-col gap-5 lg:col-start-3 lg:row-start-1">
          {sideTop}
        </div>
      ) : null}

      {/* Main dashboard sections large screen-এ দুই column জায়গা নেয়। */}
      <div className="flex min-w-0 flex-col gap-5 lg:col-span-2 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        {main}
      </div>

      {/* Optional side content নির্ধারিত side position-এ দেখায়। */}
      {side ? <div className={sideClass}>{side}</div> : null}
    </div>
  )
}

// Dashboard section header-এ reusable View all link দেখায়।
// children না দিলে default text হিসেবে "View all" ব্যবহার করে।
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

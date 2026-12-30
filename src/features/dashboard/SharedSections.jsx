// Main purpose: Provides dashboard sections shared by HR and Super Admin views.
// Dashboard sections used by more than one dashboard, so each is written only once.
//   Super Admin and HR:  TodayAtAGlance, PeopleSection
// All sections follow the Employee Dashboard card style: CardHeader with title and
// description, a ViewAllLink action, and content that fills the card height.
import { EmptyState } from '@/components/QueryState'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useSession } from '@/features/auth/useSession'
import { formatDate } from '@/lib/format'
import { SectionCard, ViewAllLink } from './cards'
import { TodayRing } from './charts'

// Company attendance today (Super Admin and HR): a ring with the four groups next to it.
// The groups and numbers are the backend's (the same as the Daily status tab); every
// person is in at most one group. People with no shift today, or on one of their
// holidays, are not counted. The middle of the ring is the total clocked in
// (still working + finished, worked out by the backend).
export function TodayAtAGlance({ data }) {
  // Permission check controls whether the "See who" link appears.
  const { can } = useSession()
  const today = data.todayAttendance
  // Hide the card when attendance data is not available.
  if (!today) {
    return null
  }

  // Build the four attendance groups shown in the ring and legend.
  const parts = [
    { label: 'Still working', hint: 'Not clocked out yet', value: today.stillWorking, fill: 'var(--attendance-working)', dot: 'bg-[var(--attendance-working)]' },
    { label: 'Finished', hint: 'Clocked in and out', value: today.finished, fill: 'var(--attendance-finished)', dot: 'bg-[var(--attendance-finished)]' },
    { label: 'On leave', hint: 'Approved leave, no clock-in', value: today.onLeave, fill: 'var(--attendance-leave)', dot: 'bg-[var(--attendance-leave)]' },
    { label: 'Not clocked in yet', hint: 'Expected to work today', value: today.notClockedInYet, fill: 'var(--attendance-absent)', dot: 'bg-[var(--attendance-absent)]' },
  ]

  // isHoliday = today is a holiday for EVERYONE.
  let description = formatDate(today.date)
  if (today.isHoliday) {
    description = description + ' · Holiday'
  }

  // All four groups are 0: nobody is planned to work today and nobody clocked in.
  let nobodyToday = true
  for (const part of parts) {
    if (part.value > 0) {
      nobodyToday = false
    }
  }

  return (
    <Card className="flex min-w-0 flex-1 flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>Today at a glance</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {can('attendance:view') ? (
          <div className="ml-auto">
            <ViewAllLink to="/attendance?view=records">See who</ViewAllLink>
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {/* Container query: the ring sits above the numbers when the card is narrow
            (side column / phone) and beside them when it is wide. */}
        <div className="@container flex flex-1 flex-col">
          <div className="flex flex-1 flex-col items-center justify-center gap-5 rounded-lg bg-[#004D3D] p-4 ring-1 ring-[#003B2F] ring-inset @2xl:flex-row @2xl:gap-6 @2xl:p-5 dark:bg-[#184536] dark:ring-[#2e6a55]">
            <TodayRing parts={parts} centerValue={today.clockedIn} centerLabel="clocked in" />
            <dl className="grid w-full flex-1 grid-cols-2 gap-x-5 gap-y-4">
              {parts.map((part) => (
                <div key={part.label} className="min-w-0">
                  <dt className="flex items-center gap-2 text-small text-[#F4F4F1]/80 dark:text-[#d2e6db]">
                    <span className={part.dot + ' size-2.5 shrink-0 rounded-sm'} aria-hidden="true" />
                    {part.label}
                  </dt>
                  <dd className="mt-0.5 text-xl font-semibold text-[#F4F4F1] tabular-nums dark:text-foreground">{part.value}</dd>
                  <dd className="text-xs text-[#F4F4F1]/75 dark:text-[#b8d2c5]">{part.hint}</dd>
                </div>
              ))}
            </dl>
          </div>
          {nobodyToday ? (
            <p className="mt-5 text-small text-muted-foreground">Nobody is planned to work today, for example on a weekend or a holiday.</p>
          ) : null}
        </div>
        {/* The ring is hidden from screen readers, so its middle number is said here. */}
        <p className="sr-only">{today.clockedIn} clocked in today.</p>
      </CardContent>
    </Card>
  )
}

// Employees who still work here, per department: a short list with a thin bar
// for each in the brand's petrol colour (the longest bar is the largest department).
// The total is the "Current employees" KPI card above.
export function PeopleSection({ data }) {
  if (!data.employeesByDepartment) {
    return null
  }

  let largest = 0
  for (const department of data.employeesByDepartment) {
    if (department.count > largest) {
      largest = department.count
    }
  }

  let content
  if (largest === 0) {
    content = <EmptyState title="No data yet" text="This list appears once there are active employee records." className="py-8" />
  } else {
    content = (
      <ul className="space-y-3">
        {data.employeesByDepartment.map((department) => (
          <li key={department.name}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate">{department.name}</span>
              <span className="font-semibold tabular-nums">{department.count}</span>
            </div>
            {/* The bar repeats the number above, so screen readers skip it. */}
            <div className="mt-1 h-1.5 rounded-full bg-muted" aria-hidden="true">
              <div className="h-full rounded-full bg-accent" style={{ width: (department.count / largest) * 100 + '%' }} />
            </div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <SectionCard title="People by department" description="Current employees in each department">
      {content}
    </SectionCard>
  )
}

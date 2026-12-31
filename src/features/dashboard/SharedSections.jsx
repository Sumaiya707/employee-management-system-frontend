// এই ফাইলের কাজ:
// HR এবং Super Admin Dashboard-এ যেসব Section দুটো Role-ই ব্যবহার করে,
// সেগুলো এখানে একবার তৈরি করে রাখা হয়েছে, যাতে একই UI বারবার লিখতে না হয়।
//
// এই ফাইলে মূলত দুটি Component আছে:
// 1. TodayAtAGlance — আজকের Company Attendance Summary দেখায়।
// 2. PeopleSection — Department অনুযায়ী Current Employee সংখ্যা দেখায়।

import { EmptyState } from '@/components/QueryState'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useSession } from '@/features/auth/useSession'
import { formatDate } from '@/lib/format'
import { SectionCard, ViewAllLink } from './cards'
import { TodayRing } from './charts'

// HR এবং Super Admin-এর জন্য আজকের Company Attendance Summary তৈরি করে।
export function TodayAtAGlance({ data }) {
  // Login করা User-এর Permission Check করার জন্য useSession ব্যবহার করা হয়েছে।
  const { can } = useSession()

  // Dashboard API থেকে আজকের Attendance Data নেওয়া হচ্ছে।
  const today = data.todayAttendance

  // Attendance Data না থাকলে এই Card Show করার প্রয়োজন নেই।
  if (!today) {
    return null
  }

  // Ring Chart এবং তার পাশে চারটি Attendance Group-এর Data তৈরি করা হচ্ছে।
  const parts = [
    { label: 'Still working', hint: 'Not clocked out yet', value: today.stillWorking, fill: 'var(--attendance-working)', dot: 'bg-[var(--attendance-working)]' },
    { label: 'Finished', hint: 'Clocked in and out', value: today.finished, fill: 'var(--attendance-finished)', dot: 'bg-[var(--attendance-finished)]' },
    { label: 'On leave', hint: 'Approved leave, no clock-in', value: today.onLeave, fill: 'var(--attendance-leave)', dot: 'bg-[var(--attendance-leave)]' },
    { label: 'Not clocked in yet', hint: 'Expected to work today', value: today.notClockedInYet, fill: 'var(--attendance-absent)', dot: 'bg-[var(--attendance-absent)]' },
  ]

  // আজকের Date Show করা হচ্ছে। আজ Company Holiday হলে পাশে Holiday লেখা যোগ হবে।
  let description = formatDate(today.date)
  if (today.isHoliday) {
    description = description + ' · Holiday'
  }

  // চারটি Attendance Group-এর সব Count 0 কি না Check করা হচ্ছে।
  // অর্থাৎ আজ কাউকে কাজের জন্য Expected করা হয়নি এবং কেউ Clock-in-ও করেনি।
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

        {/* Attendance View Permission থাকলেই See who Link Show হবে। */}
        {can('attendance:view') ? (
          <div className="ml-auto">
            <ViewAllLink to="/attendance?view=records">See who</ViewAllLink>
          </div>
        ) : null}
      </CardHeader>

      <CardContent className="flex flex-1 flex-col">
        {/* Card-এর Width অনুযায়ী Ring Chart এবং Attendance Numbers-এর Layout Adjust হয়।
            Card ছোট হলে Ring উপরে থাকবে, বড় হলে Ring ও Numbers পাশাপাশি থাকবে। */}
        <div className="@container flex flex-1 flex-col">
          <div className="flex flex-1 flex-col items-center justify-center gap-5 rounded-lg bg-[#004D3D] p-4 ring-1 ring-[#003B2F] ring-inset @2xl:flex-row @2xl:gap-6 @2xl:p-5 dark:bg-[#184536] dark:ring-[#2e6a55]">

            {/* Ring Chart-এ মোট Clocked-in Employee সংখ্যা দেখানো হচ্ছে। */}
            <TodayRing parts={parts} centerValue={today.clockedIn} centerLabel="clocked in" />

            {/* চারটি Attendance Group-এর Label, Count এবং Hint Show করা হচ্ছে। */}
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

          {/* আজ কাউকে কাজের জন্য Expected না করা হলে এই Message Show হবে। */}
          {nobodyToday ? (
            <p className="mt-5 text-small text-muted-foreground">Nobody is planned to work today, for example on a weekend or a holiday.</p>
          ) : null}
        </div>

        {/* Screen Reader ব্যবহারকারীদের জন্য Ring Chart-এর মোট Clocked-in সংখ্যা Text আকারে দেওয়া হয়েছে। */}
        <p className="sr-only">{today.clockedIn} clocked in today.</p>
      </CardContent>
    </Card>
  )
}

// Department অনুযায়ী বর্তমানে Active Employee-এর সংখ্যা Show করে।
// প্রতিটি Department-এর পাশে Employee Count অনুযায়ী একটি ছোট Bar তৈরি হয়।
export function PeopleSection({ data }) {
  // Department-wise Employee Data না থাকলে এই Section Show হবে না।
  if (!data.employeesByDepartment) {
    return null
  }

  // কোন Department-এ সবচেয়ে বেশি Employee আছে, সেই সর্বোচ্চ Count বের করা হচ্ছে।
  // পরে এই Count ব্যবহার করে প্রতিটি Department-এর Bar-এর Width নির্ধারণ হবে।
  let largest = 0
  for (const department of data.employeesByDepartment) {
    if (department.count > largest) {
      largest = department.count
    }
  }

  let content

  // কোনো Department-এ Active Employee না থাকলে EmptyState Show হবে।
  if (largest === 0) {
    content = <EmptyState title="No data yet" text="This list appears once there are active employee records." className="py-8" />
  } else {
    // Department List-এর প্রতিটি Item-এর জন্য Name, Employee Count এবং Bar তৈরি হচ্ছে।
    content = (
      <ul className="space-y-3">
        {data.employeesByDepartment.map((department) => (
          <li key={department.name}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate">{department.name}</span>
              <span className="font-semibold tabular-nums">{department.count}</span>
            </div>

            {/* Employee Count অনুযায়ী Bar-এর Width Calculate করা হচ্ছে।
                সবচেয়ে বেশি Employee থাকা Department-এর Bar হবে 100% Width। */}
            {/* Bar-টি শুধু Visual Indicator, তাই Screen Reader এটিকে Ignore করবে। */}
            <div className="mt-1 h-1.5 rounded-full bg-muted" aria-hidden="true">
              <div className="h-full rounded-full bg-accent" style={{ width: (department.count / largest) * 100 + '%' }} />
            </div>
          </li>
        ))}
      </ul>
    )
  }

  // SectionCard-এর মাধ্যমে পুরো Department-wise Employee Section তৈরি করা হচ্ছে।
  return (
    <SectionCard title="People by department" description="Current employees in each department">
      {content}
    </SectionCard>
  )
}

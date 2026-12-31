// Main purpose: Shows today's company attendance as one divided bar with a legend.
// Today's attendance as ONE divided bar (Super Admin and HR).
// Every person is in at most one part. People with no shift today, or on one of
// their holidays, are not counted (the backend decides).
//   attendance  { date, isHoliday, clockedIn, stillWorking, finished, onLeave, notClockedInYet }
//   note        optional extra text after the date, e.g. the team size
import { useSession } from '@/features/auth/useSession'
import { formatDate } from '@/lib/format'
import { SectionCard, ViewAllLink } from './cards'
import { SegmentBar } from './charts'

export function AttendanceBar({ attendance, title, note }) {
  // Check permission for the "See who" link.
  const { can } = useSession()
  // attendance থেকে চারটি গ্রুপের সংখ্যা ও "See who" লিংক তৈরি হয়।

  // Describe the four attendance groups for the bar and legend.
  const parts = [
    { label: 'Still working', hint: 'Not clocked out yet', value: attendance.stillWorking, color: 'bg-chart-1' },
    { label: 'Finished', hint: 'Clocked in and out', value: attendance.finished, color: 'bg-chart-2' },
    { label: 'On leave', hint: 'Approved leave, no clock-in', value: attendance.onLeave, color: 'bg-chart-3' },
    { label: 'Not clocked in yet', hint: 'Expected to work today', value: attendance.notClockedInYet, color: 'bg-chart-4' },
  ]

  // Build the date line with the clocked-in count and optional note.
  // তারিখ, clocked-in সংখ্যা, optional note ও holiday অবস্থা এক স্ট্রিংয়ে।
  let description = formatDate(attendance.date) + ' · ' + attendance.clockedIn + ' clocked in'
  if (note) {
    description = description + ' · ' + note
  }
  // isHoliday = today is a holiday for EVERYONE.
  if (attendance.isHoliday) {
    description = description + ' · Holiday'
  }

  return (
    <SectionCard
      title={title}
      description={description}
      action={can('attendance:view') ? <ViewAllLink to="/attendance?view=records">See who</ViewAllLink> : null}
    >
      {/* চারটি অংশের একটি বিভক্ত বার প্রিন্ট করা হয়। */}
      <SegmentBar parts={parts} />
    </SectionCard>
  )
}

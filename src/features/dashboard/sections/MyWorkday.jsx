// এই file-এ Employee, Department Head এবং HR-এর shared My Workday section আছে।
// DashboardPage.jsx dashboardConfig.js অনুযায়ী এই component render করে।
// Attendance data, shift info, permission check এবং clock-in UI এখানে আছে।

import { Link } from 'react-router'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { TodayAttendanceCard } from '@/features/attendance/TodayAttendanceCard'
import { useSession } from '@/features/auth/useSession'
import { shiftTimeText } from '@/lib/format'

// Employee + Department Head-এর shared My Workday section।
// HR-এর জন্য Roster link অতিরিক্তভাবে permission অনুযায়ী দেখানো হয়।
export function MyWorkday({ data }) {
  // Employee/Department Head-এর shared section; HR-এ roster link অতিরিক্ত।
  const { can } = useSession()

// আজকের shift-এর name এবং time text তৈরি করা হচ্ছে।
  // Shift না থাকলে "No shift today" দেখায়।
  let shiftText = 'No shift today'
  if (data.me.todayShift) {
    shiftText = data.me.todayShift.name + ' · ' + shiftTimeText(data.me.todayShift)
  }

  // HR-এর permission থাকলে shift-এর পাশে Roster link দেখানো হয়।
  const shift = (
    <span className="flex flex-wrap items-center gap-x-2">
      {shiftText}
      {can('roster:view') ? (
        <Link to="/shifts" className="text-accent underline-offset-4 hover:underline">
          Roster
        </Link>
      ) : null}
    </span>
  )

// Clock-in permission বা employee record না থাকলে fallback message দেখানো হয়।
  // clock permission বা employee record না থাকলে fallback card।
  if (!can('attendance:clock') || !data.me.employee) {
    let message = (
      <p className="text-sm text-muted-foreground">Clocking in needs an employee record linked to your account. Please contact HR.</p>
    )
    if (data.me.employee) {
      message = <div className="text-sm">Today's shift: {shift}</div>
    }
    return (
      <Card className="flex min-w-0 flex-1 flex-col">
        <CardHeader>
          <div className="min-w-0">
            <CardTitle>My workday</CardTitle>
            <CardDescription>Today's attendance</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col">{message}</CardContent>
      </Card>
    )
  }

// Permission থাকলে TodayAttendanceCard দিয়ে clock-in/out UI দেখানো হয়।
  // permission থাকলে TodayAttendanceCard দিয়ে clock-in/out UI।
  return (
    <Card className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <TodayAttendanceCard title="My workday" shift={shift} variant="workday" />
    </Card>
  )
}

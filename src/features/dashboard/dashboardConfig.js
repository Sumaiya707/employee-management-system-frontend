// চার role-এর dashboard section ও order এখানে control হয়।
// Employee + Department Head: personal layout.
// HR: organisation layout.
// Super Admin: admin layout.

// এই config-এ ডেটা নয়, শুধু role-ভিত্তিক section কম্পোনেন্ট ও ক্রম থাকে।

import { MyWorkday } from './sections/MyWorkday'
import { TodayAtAGlance } from './sections/TodayAtAGlance'

// Layout key অনুযায়ী কোন section কোন order-এ দেখাবে তা এখানে define করা হয়েছে।
export const DASHBOARD_SECTIONS = {
  // Employee Dashboard এবং Department Head Dashboard-এর shared My Workday section।
  personal: ['myWorkday'],

  // HR Dashboard: My Workday, তারপর Today at a glance।
  organisation: ['myWorkday', 'todayAtAGlance'],

  // Super Admin Dashboard: শুধু Today at a glance।
  admin: ['todayAtAGlance'],
}

// Section key থেকে actual component map করা হয়েছে।
export const DASHBOARD_COMPONENTS = {
  // myWorkday section-এর component।
  myWorkday: MyWorkday,
  todayAtAGlance: TodayAtAGlance,
}

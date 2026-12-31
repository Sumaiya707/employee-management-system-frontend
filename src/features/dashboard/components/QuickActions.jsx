// কাজ:
// Dashboard-এর উপরে ব্যবহারকারীর Role ও Permission অনুযায়ী Quick Action Button দেখানো।
// প্রতিটি Button-এ ক্লিক করলে ব্যবহারকারী সংশ্লিষ্ট Feature-এর Page-এ চলে যাবে।
// এখানে কোনো কাজ সরাসরি সম্পন্ন হয় না; শুধু নির্দিষ্ট Page খোলা হয়।

import {
  CalendarRangeIcon,
  ClipboardCheckIcon,
  InboxIcon,
  ListTodoIcon,
  PlusIcon,
  UserPlusIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { myLeavePath } from '@/config/navigation'
import { useSession } from '@/features/auth/useSession'
import { dataScope } from '@/lib/permissions'

// ব্যবহারকারীর Role, Permission এবং Dashboard Data অনুযায়ী
// কোন কোন Quick Action Button দেখানো হবে, সেই তালিকা তৈরি করে।
function buildActions(data, user, can) {
  const actions = []

  // Permission থাকলেই শুধু Action-টি তালিকায় যোগ করা হয়।
  // প্রতিটি Action-এর Page Link, Button-এর নাম ও Icon রাখা হয়।
  function add(allowed, to, label, icon) {
    if (allowed) {
      actions.push({ to: to, label: label, icon: icon })
    }
  }

  // Leave Request করতে Leave Permission এবং Employee Record দুটোই প্রয়োজন।
  // ছাড় পাওয়া মানে leave request করা যাবে না।
  const canRequestLeave = can('leave:request') && data.me.employee !== null

  // Super Admin-এর জন্য Quick Actions
  // layout অনুযায়ী সেটের action-গুলোই বাছাই করা হয়।
  if (data.layout === 'admin') {
    add(can('leave:view'), '/leave?view=history&status=pending', 'Review leave', InboxIcon)
    add(can('employees:create'), '/employees/new', 'Add employee', UserPlusIcon)

  // HR-এর জন্য Quick Actions
  } else if (data.layout === 'organisation') {
    add(can('employees:create'), '/employees/new', 'Add employee', UserPlusIcon)
    add(can('leave:view'), '/leave?view=history&status=pending', 'Review leave', InboxIcon)
    add(can('attendance:view'), '/attendance?view=records', 'Attendance', ClipboardCheckIcon)

  // Department Head-এর জন্য Quick Actions
  } else if (dataScope(user) === 'department') {
    add(canRequestLeave, myLeavePath(user) + '?new=1', 'Request leave', PlusIcon)
    add(can('dashboard:view'), '/tasks', 'Team tasks', ListTodoIcon)
    add(can('roster:view'), '/schedule', 'My schedule', CalendarRangeIcon)

  // Employee-এর জন্য Quick Actions
  } else {
    add(canRequestLeave, myLeavePath(user) + '?new=1', 'Request leave', PlusIcon)
    add(can('dashboard:view'), '/tasks', 'My tasks', ListTodoIcon)
    add(can('roster:view'), '/schedule', 'My schedule', CalendarRangeIcon)
  }

  return actions
}

// Dashboard-এ Quick Action Button তৈরি ও showing মূল Component।*****************
export function QuickActions({ data }) {
  // বর্তমানে Login করা ব্যবহারকারীর তথ্য ও Permission নেওয়া হয়।
  const { user, can } = useSession()

  // ব্যবহারকারীর Role ও Permission অনুযায়ী Button-এর তালিকা তৈরি।
  const actions = buildActions(data, user, can)

  // দেখানোর মতো কোনো Action না থাকলে পুরো Quick Actions অংশ লুকানো হয়।
  if (actions.length === 0) {
    return null
  }

  return (
    // Dashboard Header-এর Quick Action Button-গুলোর Container।
    <nav aria-label="Quick actions" className="flex flex-wrap items-center gap-2 md:justify-end">

      {/* প্রথম Button-টি Highlighted থাকে, বাকি Button-গুলো Outline Style ব্যবহার করে। */}
      {actions.map((action, index) => (
        <Button
          key={action.to}
          asChild
          variant={index === 0 ? 'accent' : 'outline'}
          size="sm"
          className={
            index === 0
              ? 'bg-[#C2FF3D] text-[#050505] hover:bg-[#B4F023] dark:bg-[#c2ec74] dark:text-[#10200c] dark:hover:bg-[#cff288]'
              : undefined
          }
        >
          {/* Button-এ ক্লিক করলে সংশ্লিষ্ট Feature-এর Page খোলে। */}
          <Link to={action.to}>
            <action.icon aria-hidden="true" />
            {action.label}
          </Link>
        </Button>
      ))}
    </nav>
  )
}

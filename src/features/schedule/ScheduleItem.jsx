// One item of a day in My Schedule: a shift, a holiday, leave, a day off or a
// company event. This is the ONLY place that decides how each item type looks.
//
// Approved and pending leave never differ by colour alone:
//   approved -> solid green label with a check icon
//   pending  -> dashed amber outline, a clock icon and "(pending)" in the text
// Company events: a party-popper icon on an outlined card label, "✓" when I registered.
import { BriefcaseIcon, CalendarHeartIcon, CheckIcon, Clock3Icon, CoffeeIcon, MinusIcon, PartyPopperIcon } from 'lucide-react'
import { HOLIDAY_CATEGORY_LABELS } from '@/lib/format'
import { cn } from '@/lib/utils'

// The text of a shift's hours: "09:00–17:00", or "... (+1)" when the shift's times
// end the next morning (generic overnight date handling, not a regular company shift).
function hoursText(item) {
  let text = item.startTime + '–' + item.endTime
  if (item.isOvernight) {
    text = text + ' (+1)'
  }
  return text
}

// For each item: its icon, its colours, its short text (in a month cell) and its
// longer text (in the week view and the tooltip).
function itemLook(item) {
  if (item.type === 'shift') {
    return {
      icon: BriefcaseIcon,
      style: 'bg-primary/10 text-primary',
      short: (item.startTime ? item.startTime + ' ' : '') + item.name,
      long: item.name + ' · ' + hoursText(item),
    }
  }
  if (item.type === 'holiday') {
    let kind = 'Holiday'
    if (item.category) {
      kind = HOLIDAY_CATEGORY_LABELS[item.category] + ' holiday'
    }
    let text = item.name
    if (item.dateStatus === 'tentative') {
      text = text + ' (tentative)'
    }
    return { icon: CalendarHeartIcon, style: 'bg-accent text-accent-foreground', short: text, long: text + ' · ' + kind }
  }
  if (item.type === 'leave') {
    if (item.status === 'approved') {
      return { icon: CheckIcon, style: 'bg-success-soft text-success', short: item.leaveTypeName, long: item.leaveTypeName + ' (approved)' }
    }
    return {
      icon: Clock3Icon,
      style: 'border border-dashed border-warning bg-transparent text-warning',
      short: item.leaveTypeName + ' (pending)',
      long: item.leaveTypeName + ' (pending approval)',
    }
  }
  if (item.type === 'event') {
    let registered = ''
    if (item.isRegistered) {
      registered = ' · Registered'
    }
    return {
      icon: PartyPopperIcon,
      style: 'border border-primary/40 bg-card text-foreground',
      short: (item.startTime ? item.startTime + ' ' : '') + item.title + (item.isRegistered ? ' ✓' : ''),
      long: item.title + ' · ' + item.startTime + '–' + item.endTime + ' · ' + item.location + registered,
    }
  }
  if (item.type === 'dayOff') {
    return { icon: CoffeeIcon, style: 'text-muted-foreground', short: 'Day off', long: 'Weekly day off' }
  }
  // "noShift": a working day without a roster entry.
  return { icon: MinusIcon, style: 'text-muted-foreground', short: 'No shift', long: 'No shift assigned' }
}

// compact = a small one-line label (month view); otherwise a larger card (week view).
export function ScheduleItem({ item, compact, faded }) {
  const look = itemLook(item)
  const Icon = look.icon
  return (
    <div
      title={look.long}
      className={cn(
        'flex min-w-0 gap-1.5 rounded font-medium',
        compact ? 'items-center px-1.5 py-0.5 text-[11px] leading-4' : 'items-start px-2 py-1.5 text-[13px]',
        look.style,
        faded ? 'opacity-50' : ''
      )}
    >
      <Icon className={cn('shrink-0', compact ? 'size-3' : 'size-4')} aria-hidden="true" />
      <span className={compact ? 'truncate' : 'min-w-0 break-words'}>{compact ? look.short : look.long}</span>
    </div>
  )
}

// The colour key shown under the calendar.
export function ScheduleLegend() {
  const examples = [
    { type: 'shift', name: 'Shift', startTime: '', endTime: '' },
    { type: 'holiday', name: 'Holiday' },
    { type: 'leave', status: 'approved', leaveTypeName: 'Approved leave' },
    { type: 'leave', status: 'pending', leaveTypeName: 'Leave' },
    { type: 'event', title: 'Company event', startTime: '' },
    { type: 'dayOff' },
  ]
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {examples.map((example) => (
        <ScheduleItem key={example.type + (example.status || '')} item={example} compact />
      ))}
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <span className="size-3.5 rounded-full bg-accent" aria-hidden="true" />
        Today
      </span>
    </div>
  )
}

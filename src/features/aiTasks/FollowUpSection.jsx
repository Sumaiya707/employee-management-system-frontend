// Follow-ups (HR: everyone; Department Head: their own team).
// PeopleDesk lists who needs to act on each topic, from real records. "Prepare
// reminders" lets the AI draft the message; the sender confirms before sending.
import { useState } from 'react'
import { BellRingIcon, CalendarXIcon, CircleCheckIcon, ClockAlertIcon, Loader2Icon, UserRoundPenIcon } from 'lucide-react'
import { toast } from 'sonner'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { normalizeError } from '@/lib/apiError'
import { cn } from '@/lib/utils'
import { AiTaskSection } from './AiTaskSection'
import { ReminderDialog } from './ReminderDialog'
import { useGetFollowUpsQuery, usePrepareReminderMutation } from './aiTasksApi'

// An icon for each follow-up topic (backend: services/aiTasks.service.js TOPICS).
const TOPIC_ICONS = {
  missing_clock_out: ClockAlertIcon,
  no_attendance: CalendarXIcon,
  missing_details: UserRoundPenIcon,
}

export function FollowUpSection() {
  const followUps = useGetFollowUpsQuery(undefined, { refetchOnFocus: true })
  const [prepare, prepareState] = usePrepareReminderMutation()
  const [preparingTopic, setPreparingTopic] = useState(null)
  const [draft, setDraft] = useState(null)
  const data = followUps.data

  // The AI drafts the reminder (nothing is sent), then the dialog shows the draft.
  async function handlePrepare(topic) {
    setPreparingTopic(topic)
    try {
      setDraft(await prepare(topic).unwrap())
    } catch (error) {
      toast.error('Could not prepare the reminder', { description: normalizeError(error).message })
    }
    setPreparingTopic(null)
  }

  return (
    <AiTaskSection
      id="follow-ups"
      title={data && data.group === 'team' ? 'Team follow-ups' : 'Employee follow-ups'}
      hint="PeopleDesk chooses the people from records. AI only drafts the reminder text; nothing is sent until you confirm."
    >
      <Card className="overflow-hidden">
        {followUps.isLoading ? <LoadingRows rows={3} /> : null}
        {followUps.isError ? <ErrorState error={followUps.error} onRetry={followUps.refetch} /> : null}
        {data ? (
          <ul className="divide-y">
            {data.topics.map((item) => {
              const waiting = item.people.filter((person) => !person.remindedToday).length
              const count = item.people.length
              const Icon = TOPIC_ICONS[item.topic] || BellRingIcon
              return (
                <li key={item.topic} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-md', count > 0 ? 'bg-warning-soft text-warning' : 'bg-muted text-muted-foreground')}>
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{item.title}</p>
                      <p className="text-[13px] text-muted-foreground">{item.description}</p>
                      {count > 0 ? (
                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {item.people
                            .slice(0, 3)
                            .map((person) => person.name)
                            .join(', ')}
                          {count > 3 ? ' and ' + (count - 3) + ' more' : ''}
                          {waiting < count ? ' · ' + (count - waiting) + ' already reminded today' : ''}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 pl-12 sm:justify-end sm:pl-0">
                    {count > 0 ? (
                      <p className="text-right">
                        <span className="block text-lg leading-none font-semibold text-foreground tabular-nums">{count}</span>
                        <span className="text-xs text-muted-foreground">{count === 1 ? 'employee' : 'employees'}</span>
                      </p>
                    ) : (
                      <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-success">
                        <CircleCheckIcon className="size-4" aria-hidden="true" />
                        All clear
                      </p>
                    )}
                    <Button size="sm" variant="outline" className="w-40" disabled={waiting === 0 || prepareState.isLoading} onClick={() => handlePrepare(item.topic)}>
                      {preparingTopic === item.topic ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <BellRingIcon aria-hidden="true" />}
                      {preparingTopic === item.topic ? 'AI is drafting…' : 'Prepare reminders'}
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : null}
      </Card>
      {draft ? <ReminderDialog draft={draft} onClose={() => setDraft(null)} /> : null}
    </AiTaskSection>
  )
}

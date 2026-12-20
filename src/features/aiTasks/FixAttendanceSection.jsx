// "Fix my attendance": the user's own attendance problems (real records) and
// their correction requests. Each problem has a "Prepare correction" button.
import { useState } from 'react'
import { WrenchIcon } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { normalizeError } from '@/lib/apiError'
import { formatTime } from '@/lib/format'
import { AiTaskSection } from './AiTaskSection'
import { CorrectionDialog } from './CorrectionDialog'
import { useCancelCorrectionMutation, useGetMyCorrectionsQuery } from './aiTasksApi'

const STATUS_BADGES = {
  pending: { label: 'Waiting for HR', variant: 'warning' },
  applied: { label: 'Applied by HR', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
  cancelled: { label: 'Cancelled', variant: 'neutral' },
}

export function FixAttendanceSection() {
  const mine = useGetMyCorrectionsQuery()
  const [cancel, cancelState] = useCancelCorrectionMutation()
  const [openProblem, setOpenProblem] = useState(null)

  async function handleCancel(id) {
    try {
      await cancel(id).unwrap()
      toast.success('Request cancelled')
    } catch (error) {
      toast.error('Not cancelled', { description: normalizeError(error).message })
    }
  }

  const data = mine.data
  return (
    <AiTaskSection
      id="fix-my-attendance"
      title="Fix my attendance"
      count={data ? data.problems.length : null}
      hint="Days in the last 30 days with an attendance problem. AI drafts the correction from the records; you check it, then send it to HR."
    >
      {mine.isLoading ? (
        <Card>
          <LoadingRows rows={3} />
        </Card>
      ) : null}
      {mine.isError ? <ErrorState error={mine.error} onRetry={mine.refetch} /> : null}
      {data ? (
        <div className="space-y-5">
          {data.problems.length === 0 ? (
            <Card>
              <EmptyState title="Nothing to fix" text="Your attendance in the last 30 days has no missing clock-outs or unrecorded planned days." className="py-8" />
            </Card>
          ) : (
            <Card className="overflow-hidden">
              <ul className="divide-y">
                {data.problems.map((problem) => (
                  <li key={problem.date} className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{problem.dayLabel}</p>
                      <p className="text-[13px] text-muted-foreground">
                        {problem.kind === 'missing_clock_out' ? 'Clocked in at ' + problem.clockInTime + ', no clock-out' : 'Shift planned, no attendance recorded'}
                      </p>
                    </div>
                    {problem.hasPendingRequest ? (
                      <Badge variant="warning">Request sent</Badge>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => setOpenProblem(problem)}>
                        <WrenchIcon aria-hidden="true" />
                        Prepare correction
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {data.requests.length > 0 ? (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-foreground">My correction requests</h3>
              <Card className="overflow-hidden">
                <ul className="divide-y">
                  {data.requests.map((item) => {
                    const badge = STATUS_BADGES[item.status]
                    return (
                      <li key={item.id} className="space-y-1 px-4 py-3.5 text-sm sm:px-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium">
                            {item.workDate} · {item.clockIn ? formatTime(item.clockIn) + ' – ' : 'clock-out '}
                            {formatTime(item.clockOut)}
                          </span>
                          <Badge variant={badge.variant} dot>
                            {badge.label}
                          </Badge>
                        </div>
                        <p className="text-[13px] text-muted-foreground">{item.reason}</p>
                        {item.reviewNote ? <p className="text-[13px]">HR note: {item.reviewNote}</p> : null}
                        {item.status === 'pending' ? (
                          <Button size="sm" variant="ghost" className="-ml-2 text-muted-foreground" disabled={cancelState.isLoading} onClick={() => handleCancel(item.id)}>
                            Cancel request
                          </Button>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              </Card>
            </div>
          ) : null}
        </div>
      ) : null}
      {openProblem ? <CorrectionDialog problem={openProblem} onClose={() => setOpenProblem(null)} /> : null}
    </AiTaskSection>
  )
}

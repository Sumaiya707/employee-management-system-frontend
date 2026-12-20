// The lunch break line on the dashboard: "Start lunch", then a small "in progress"
// badge, then what was taken. 20 minutes, once a day. A reminder only: it never
// changes attendance or pay.
// While the lunch runs, the countdown and "End Lunch" are in the window in the
// middle of the screen (LunchBreakModal.jsx), so there is only one countdown.
import { CoffeeIcon, Loader2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { normalizeError } from '@/lib/apiError'
import { formatTime } from '@/lib/format'
import { useGetTodayLunchQuery, useStartLunchMutation } from './lunchApi'

//   embedded  optional: true when it sits inside another card (the dashboard's
//             "My day"); then it has no card border of its own. Same behaviour.
export function LunchTimer({ embedded = false }) {
  const today = useGetTodayLunchQuery()
  const [startLunch, startState] = useStartLunchMutation()
  // Also busy while the new state loads, so the button cannot be clicked twice.
  const busy = startState.isLoading || today.isFetching

  async function handleStart() {
    try {
      await startLunch().unwrap()
    } catch (error) {
      toast.error('Lunch timer not updated', { description: normalizeError(error).message })
      today.refetch()
    }
  }

  let body
  if (today.isLoading) {
    body = <LoadingRows rows={1} className="w-32 flex-none p-0" />
  } else if (today.isError) {
    body = <ErrorState error={today.error} onRetry={today.refetch} className="py-2" />
  } else if (today.data.lunch && today.data.lunch.endedAt) {
    const lunch = today.data.lunch
    const minutes = Math.round(lunch.usedSeconds / 60)
    body = (
      <p className="text-sm">
        Taken {formatTime(lunch.startedAt)} – {formatTime(lunch.endedAt)} <span className="text-muted-foreground">({minutes} min)</span>
      </p>
    )
  } else if (today.data.lunch) {
    // Running: the window in the middle of the screen shows the time left.
    const endsAt = new Date(new Date(today.data.lunch.startedAt).getTime() + today.data.limitMinutes * 60 * 1000)
    body = (
      <Badge variant="accent" dot>
        In progress · until {formatTime(endsAt)}
      </Badge>
    )
  } else if (today.data.isClockedIn) {
    body = (
      <Button size="sm" variant="outline" onClick={handleStart} disabled={busy}>
        {startState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <CoffeeIcon aria-hidden="true" />}
        Start lunch
      </Button>
    )
  } else {
    body = <p className="text-sm text-muted-foreground">Available while you are clocked in</p>
  }

  const content = (
    <>
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden="true" className="flex size-8 flex-none items-center justify-center rounded-full bg-warning-soft text-warning">
          <CoffeeIcon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium">Lunch break</p>
          <p className="text-xs text-muted-foreground">20 minutes, once a day · does not affect attendance or pay</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">{body}</div>
    </>
  )

  // One compact line; it wraps on narrow cards.
  if (embedded) {
    return <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">{content}</div>
  }

  return <Card className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4">{content}</Card>
}

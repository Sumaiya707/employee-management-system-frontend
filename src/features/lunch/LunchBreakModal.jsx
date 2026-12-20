// The lunch break window: shown in the middle of the screen while the logged-in
// person's lunch is running, on every page (it is placed once in layouts/AppLayout.jsx).
//
// It uses the SAME lunch data and the SAME "End lunch" action as the dashboard
// (lunchApi.js), so there is only one lunch record and one countdown.
// The start time is saved on the server, so after a page refresh the window opens
// again with the correct time left. It closes by itself when the lunch has ended.
//
// A reminder only: lunch never changes attendance or pay.
//
// Layout: a header (icon, title, status), a slightly darker middle band with the
// clock and the progress bar, and the "End Lunch" button at the bottom.
// Colours: only the theme colours (index.css), so light and dark mode both work.
// The teal "accent" is used sparingly: the top line, the icon, the status dot and the bar.
import { InfoIcon, Loader2Icon, UtensilsCrossedIcon } from 'lucide-react'
import { useEffect } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useSession } from '@/features/auth/useSession'
import { normalizeError } from '@/lib/apiError'
import { twoDigits } from '@/lib/calendarDates'
import { formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useEndLunchMutation, useGetTodayLunchQuery } from './lunchApi'
import { useLunchSeconds } from './useLunchSeconds'

// One block of the clock, e.g. "05" with "MINUTES" under it.
function DigitGroup({ value, label, isOver }) {
  return (
    <div className="flex w-[4.75rem] flex-col items-center sm:w-[5.75rem]">
      <span
        className={cn(
          'flex h-[4.75rem] w-full items-center justify-center rounded-lg border bg-popover text-[2.625rem] leading-none font-medium tracking-tight tabular-nums shadow-xs sm:h-[5.5rem] sm:text-[3.25rem]',
          isOver ? 'border-danger/30 text-danger' : 'text-foreground',
        )}
      >
        {twoDigits(value)}
      </span>
      <span className="mt-2.5 text-[10.5px] leading-none font-medium tracking-[0.16em] text-muted-foreground uppercase">{label}</span>
    </div>
  )
}

// The ":" between two blocks, centred on the digit blocks (not on the labels).
function Separator() {
  return (
    <span
      aria-hidden="true"
      className="flex h-[4.75rem] items-center pb-1.5 text-3xl font-medium text-muted-foreground sm:h-[5.5rem] sm:text-4xl"
    >
      :
    </span>
  )
}

// The clock, the progress bar and the button, while the lunch is running.
//   lunch        { startedAt, usedSeconds } from GET /api/lunch/today
//   loadedAt     when that answer arrived (the countdown goes on from there)
//   limitSeconds the whole break in seconds (20 minutes = 1200)
function RunningLunch({ lunch, loadedAt, limitSeconds, onEnd, busy, ending }) {
  const used = useLunchSeconds(lunch.usedSeconds, loadedAt)
  const isOver = used >= limitSeconds

  useEffect(() => {
    if (isOver) {
      // The id shows the reminder only once.
      toast.warning('Your lunch time is over', { id: 'lunch-over', description: 'Press “End Lunch” when you are back.' })
    }
  }, [isOver])

  // Seconds left, or (after the 20 minutes) seconds over the limit.
  let shown = limitSeconds - used
  if (isOver) {
    shown = used - limitSeconds
  }
  const hours = Math.floor(shown / 3600)
  const minutes = Math.floor((shown % 3600) / 60)
  const seconds = shown % 60

  // How much of the break is used, 0 to 100.
  const percentUsed = Math.min(100, Math.round((used / limitSeconds) * 100))
  const endsAt = new Date(new Date(lunch.startedAt).getTime() + limitSeconds * 1000)

  let caption = 'Time remaining'
  if (isOver) {
    caption = 'Over your break time by'
  }

  return (
    <>
      {/* Middle band: slightly darker than the window, so the white digit blocks stand out. */}
      <div className="border-y bg-muted/50 px-5 py-6 sm:px-7 dark:bg-background/40">
        <p className={cn('text-center text-xs font-medium tracking-[0.14em] uppercase', isOver ? 'text-danger' : 'text-muted-foreground')}>
          {caption}
        </p>

        {/* role="timer": screen readers do not read every second aloud. */}
        <div
          role="timer"
          aria-label={caption + ' ' + hours + ' hours ' + minutes + ' minutes ' + seconds + ' seconds'}
          className="mt-4 flex items-start justify-center gap-1.5 sm:gap-2.5"
        >
          <DigitGroup value={hours} label="Hours" isOver={isOver} />
          <Separator />
          <DigitGroup value={minutes} label="Minutes" isOver={isOver} />
          <Separator />
          <DigitGroup value={seconds} label="Seconds" isOver={isOver} />
        </div>

        <div className="mt-7">
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-muted-foreground">Break used</span>
            <span className={cn('font-semibold tabular-nums', isOver ? 'text-danger' : 'text-foreground')}>{percentUsed}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Lunch break used"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percentUsed}
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border dark:bg-muted"
          >
            <div
              className={cn('h-full rounded-full transition-[width] duration-1000 ease-linear', isOver ? 'bg-danger' : 'bg-accent')}
              style={{ width: percentUsed + '%' }}
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted-foreground tabular-nums">
            <span>
              Started <span className="font-medium text-foreground">{formatTime(lunch.startedAt)}</span>
            </span>
            <span>
              Ends <span className="font-medium text-foreground">{formatTime(endsAt)}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Action. */}
      <div className="px-5 pt-5 pb-5 sm:px-7 sm:pb-6">
        <Button size="lg" className="h-11 w-full text-[15px] font-semibold shadow-sm" onClick={onEnd} disabled={busy}>
          {ending ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          End Lunch
        </Button>
        <p className="mt-3 text-center text-xs text-balance text-muted-foreground">
          <InfoIcon className="mr-1.5 inline-block size-3.5 align-[-3px]" aria-hidden="true" />
          Only a reminder for you: it does not change your attendance or pay.
        </p>
      </div>
    </>
  )
}

export function LunchBreakModal() {
  const { can } = useSession()
  // Lunch is for people who clock in (the same permission as the backend route).
  const canUseLunch = can('attendance:clock')
  const today = useGetTodayLunchQuery(undefined, { skip: !canUseLunch })
  const [endLunch, endState] = useEndLunchMutation()

  // Open only while today's lunch is running. An error (for example an account
  // without an employee record) shows nothing here.
  const lunch = today.data ? today.data.lunch : null
  const isRunning = Boolean(canUseLunch && lunch && !lunch.endedAt)
  if (!isRunning) {
    return null
  }

  // Also busy while the new state loads, so the button cannot be clicked twice.
  const busy = endState.isLoading || today.isFetching

  async function handleEnd() {
    try {
      await endLunch().unwrap()
    } catch (error) {
      toast.error('Lunch timer not updated', { description: normalizeError(error).message })
      today.refetch()
    }
  }

  const limitMinutes = today.data.limitMinutes

  return (
    // The window stays open while the lunch runs: no close button, and Escape or a
    // click outside does not close it. "End Lunch" ends the lunch and closes it.
    <Dialog open>
      <DialogContent
        showClose={false}
        className="max-w-[27rem] rounded-xl shadow-2xl"
        onEscapeKeyDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <div className="overflow-y-auto">
          {/* A thin teal line along the top edge. */}
          <div aria-hidden="true" className="h-1 bg-accent" />

          {/* Header: icon, title and subtitle, and the status on the right. */}
          <div className="flex items-start gap-3.5 px-5 pt-5 pb-5 sm:px-7 sm:pt-6">
            <span
              aria-hidden="true"
              className="flex size-10 flex-none items-center justify-center rounded-lg border bg-accent-soft text-accent-soft-foreground"
            >
              <UtensilsCrossedIcon className="size-[1.125rem]" strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-lg leading-snug font-semibold tracking-tight">Lunch Break in Progress</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px]">Your scheduled {limitMinutes}-minute break</DialogDescription>
            </div>
            <span className="mt-0.5 hidden flex-none items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium text-muted-foreground sm:inline-flex">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
              On break
            </span>
          </div>

          <RunningLunch
            lunch={lunch}
            loadedAt={today.fulfilledTimeStamp}
            limitSeconds={limitMinutes * 60}
            onEnd={handleEnd}
            busy={busy}
            ending={endState.isLoading}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

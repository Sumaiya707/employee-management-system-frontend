// The three steps of a monthly payroll: Draft → Submitted → Finalised.
// A returned payroll is back at the first step.
import { CheckIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

const STEPS = ['Draft', 'Submitted', 'Finalised']

// Which step a status belongs to (0 = the first step).
const STEP_OF_STATUS = { draft: 0, returned: 0, submitted: 1, finalised: 2 }

export function RunProgress({ status }) {
  const currentStep = STEP_OF_STATUS[status]

  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 sm:gap-x-3" aria-label="Payroll progress">
      {STEPS.map((step, index) => {
        // Finalised is the last step, so it also counts as done.
        const isDone = index < currentStep || status === 'finalised'
        const isCurrent = index === currentStep

        return (
          <li key={step} className="flex items-center gap-1.5 sm:gap-2" aria-current={isCurrent ? 'step' : undefined}>
            {index > 0 ? <span className="mr-1 hidden h-px w-8 bg-border sm:block" aria-hidden="true" /> : null}
            <span
              aria-hidden="true"
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                isDone && 'border-transparent bg-success-soft text-success',
                isCurrent && !isDone && 'border-transparent bg-accent text-accent-foreground',
                !isDone && !isCurrent && 'text-muted-foreground',
              )}
            >
              {isDone ? <CheckIcon className="size-3.5" /> : index + 1}
            </span>
            <span className={cn('text-[13px]', isCurrent ? 'font-medium' : 'text-muted-foreground')}>{step}</span>
          </li>
        )
      })}
    </ol>
  )
}

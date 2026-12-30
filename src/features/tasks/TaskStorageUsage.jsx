// Main purpose: Shows a small pill with task file storage usage and warnings.
// A small pill in the page header for Super Admin and HR: the state of the task
// file storage. Secondary on purpose, but never hidden:
//   not set up    amber pill "File storage not set up" (hover / screen readers
//                 get the full explanation)
//   set up        "1.2 GB of 20 GB" with a tiny bar; amber when almost full
// The limit (STORAGE_QUOTA_GB) and the warning level (STORAGE_WARN_PERCENT) are
// backend settings; see docs/STORAGE.md in the backend.
import { HardDriveIcon, TriangleAlertIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { fileSizeText } from './taskFileUpload'
import { useGetTaskStorageUsageQuery } from './tasksApi'

const PILL = 'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs whitespace-nowrap'

// Loads storage usage and renders nothing until it is ready.
export function TaskStorageUsage() {
  // Load storage usage from the server.
  const usage = useGetTaskStorageUsageQuery()
  if (!usage.data) {
    return null
  }
  const data = usage.data

  if (!data.isConfigured) {
    const explanation = 'File storage is not set up, so files cannot be attached to tasks yet.'
    return (
      <span role="status" title={explanation} className={cn(PILL, 'border-warning/30 bg-warning-soft font-medium text-warning')}>
        <TriangleAlertIcon className="size-3.5 shrink-0" aria-hidden="true" />
        File storage not set up
        <span className="sr-only">: {explanation}</span>
      </span>
    )
  }

  const title = 'Task files use ' + data.percent + '% of the storage' + (data.isWarning ? ' (almost full)' : '')
  return (
    <span title={title} className={cn(PILL, data.isWarning ? 'border-warning/30 bg-warning-soft font-medium text-warning' : 'bg-card text-muted-foreground')}>
      <HardDriveIcon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="tabular-nums">
        {fileSizeText(data.usedBytes)} of {fileSizeText(data.quotaBytes)}
      </span>
      <span className="h-1 w-10 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Task file storage used" aria-valuenow={Math.round(data.percent)} aria-valuemin={0} aria-valuemax={100}>
        <span className={cn('block h-full rounded-full', data.isWarning ? 'bg-chart-3 dark:bg-warning' : 'bg-accent')} style={{ width: Math.min(100, data.percent) + '%' }} />
      </span>
    </span>
  )
}

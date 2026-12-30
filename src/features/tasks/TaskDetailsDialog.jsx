// Main purpose: Opens a dialog with all details, actions, comments and history of a task.
// The details of one task in a dialog: the facts, the instructions, the
// submitted work (when there is one), the actions, the comments and the status history.
//   taskId   the task to show
//   onEdit   opens the edit form (managers)
//   onClose  closes the dialog
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ErrorState, LoadingRows } from '@/components/QueryState'
import { formatDate, formatDateTime, fullName } from '@/lib/format'
import { DueDateText, StageMeter, TaskPriorityBadge, TaskStatusBadge } from './TaskBadges'
import { TaskActions } from './TaskActions'
import { TaskFileList } from './TaskFileList'
import { TaskComments, TaskHistory } from './TaskTimeline'
import { useGetTaskQuery } from './tasksApi'

// One "label: value" pair in the facts grid.
function Fact({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm break-words">{children}</dd>
    </div>
  )
}

// The latest submission: the completion note and the files, for the review.
function SubmissionSummary({ task }) {
  const submission = task.submission
  return (
    <section className="rounded-md border bg-muted/30 p-3">
      <h3 className="text-sm font-semibold">Submitted work</h3>
      <p className="text-xs text-muted-foreground">
        {submission.by ? submission.by.name + ' · ' : ''}
        {formatDateTime(submission.submittedAt)}
      </p>
      <p className="mt-2 text-sm break-words whitespace-pre-line">{submission.note}</p>
      {submission.files.length === 0 ? <p className="mt-1 text-xs text-muted-foreground">No files were attached to the submission.</p> : null}
      <TaskFileList taskId={task.id} files={submission.files} />
    </section>
  )
}

// Shows the full details of a loaded task.
function TaskDetails({ task, onEdit }) {
  const employee = task.assignedTo
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <TaskStatusBadge status={task.status} />
        <TaskPriorityBadge priority={task.priority} />
      </div>

      {/* Why the task came back or was stopped. */}
      {task.status === 'ongoing' && task.returnReason ? (
        <Alert variant="warning">
          <span className="font-medium">Changes requested:</span> {task.returnReason}
        </Alert>
      ) : null}
      {task.status === 'cancelled' && task.cancelReason ? (
        <Alert variant="info">
          <span className="font-medium">Cancelled:</span> {task.cancelReason}
        </Alert>
      ) : null}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        <Fact label="Assigned to">
          {fullName(employee)} <span className="text-muted-foreground">#{employee.employeeCode}</span>
          {employee.department ? <span className="block text-xs text-muted-foreground">{employee.department.name}</span> : null}
        </Fact>
        <Fact label="Assigned by">{task.createdBy ? task.createdBy.name : '—'}</Fact>
        <Fact label="Created">{formatDate(task.createdAt)}</Fact>
        <Fact label="Start date">{task.startDate ? formatDate(task.startDate) : 'Not set'}</Fact>
        <Fact label="Due date">
          <DueDateText task={task} />
        </Fact>
        <Fact label="Stage">
          <StageMeter task={task} />
        </Fact>
      </dl>

      <section>
        <h3 className="mb-1 text-sm font-semibold">Instructions</h3>
        <p className="text-sm break-words whitespace-pre-line text-foreground/90">{task.description || 'No instructions were added.'}</p>
      </section>
      {task.notes ? (
        <section>
          <h3 className="mb-1 text-sm font-semibold">Additional notes</h3>
          <p className="text-sm break-words whitespace-pre-line text-foreground/90">{task.notes}</p>
        </section>
      ) : null}

      {task.submission && (task.status === 'in_review' || task.status === 'completed') ? <SubmissionSummary task={task} /> : null}

      <TaskActions key={task.status} task={task} onEdit={onEdit} />

      <TaskComments task={task} />
      <TaskHistory history={task.history} />
    </div>
  )
}

// Loads the task and shows it in a dialog.
export function TaskDetailsDialog({ taskId, onEdit, onClose }) {
  // Fetch the latest task details from the server.
  const query = useGetTaskQuery(taskId)

  let title = 'Task'
  if (query.data) {
    title = query.data.title
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="break-words">{title}</DialogTitle>
          <DialogDescription>Task details, comments and history</DialogDescription>
        </DialogHeader>
        <DialogBody>
          {query.isLoading ? <LoadingRows rows={6} className="p-0" /> : null}
          {query.isError ? <ErrorState error={query.error} onRetry={query.refetch} /> : null}
          {query.data ? <TaskDetails task={query.data} onEdit={() => onEdit(query.data)} /> : null}
        </DialogBody>
      </DialogContent>
    </Dialog>
  )
}

// Main purpose: Shows task comments, comment form and status history.
// The communication on a task: comments, progress updates and submissions
// (newest last, with their files), a box to add a comment, and the status history.
import { Loader2Icon, SendIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { normalizeError } from '@/lib/apiError'
import { formatDateTime } from '@/lib/format'
import { TaskStatusBadge } from './TaskBadges'
import { TASK_STATUS_LABELS } from './taskLabels'
import { TaskFileList } from './TaskFileList'
import { useAddTaskCommentMutation } from './tasksApi'

// Lists comments and lets the user add a new one.
export function TaskComments({ task }) {
  const [addComment, commentState] = useAddTaskCommentMutation()
  const [text, setText] = useState('')

  // Sends a non-empty comment and clears the text box.
  async function handleSend(event) {
    event.preventDefault()
    if (text.trim() === '') {
      return
    }
    try {
      await addComment({ id: task.id, text: text.trim() }).unwrap()
      setText('')
    } catch (error) {
      toast.error('Comment not added', { description: normalizeError(error).message })
    }
  }

  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold">Comments and updates</h3>
      {task.comments.length === 0 ? <p className="text-[13px] text-muted-foreground">No comments yet.</p> : null}
      <ul className="space-y-2">
        {task.comments.map((comment) => (
          <li key={comment.id} className="rounded-md border px-3 py-2">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px]">
              <span className="font-medium">{comment.author ? comment.author.name : '—'}</span>
              <span className="text-xs text-muted-foreground">{formatDateTime(comment.createdAt)}</span>
            </p>
            {comment.isSubmission ? <p className="text-xs font-medium text-accent">Submitted for review</p> : null}
            {comment.status && !comment.isSubmission ? <p className="text-xs font-medium text-accent">Moved to {TASK_STATUS_LABELS[comment.status] || comment.status}</p> : null}
            <p className="mt-0.5 text-sm break-words whitespace-pre-line">{comment.text}</p>
            <TaskFileList taskId={task.id} files={comment.files} />
          </li>
        ))}
      </ul>

      {task.allowedActions.comment ? (
        <form onSubmit={handleSend} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
          <label htmlFor="taskComment" className="sr-only">
            Add a comment
          </label>
          <Textarea id="taskComment" rows={2} maxLength={1000} placeholder="Write a comment…" value={text} onChange={(event) => setText(event.target.value)} className="min-h-0 flex-1" />
          <Button type="submit" variant="outline" disabled={commentState.isLoading || text.trim() === ''}>
            {commentState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <SendIcon aria-hidden="true" />}
            Send
          </Button>
        </form>
      ) : (
        <p className="mt-3 text-[13px] text-muted-foreground">This task is closed, so no new comments can be added.</p>
      )}
    </section>
  )
}

// Lists the status changes of the task in order.
export function TaskHistory({ history }) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold">Status history</h3>
      <ol className="space-y-3 border-l pl-4">
        {history.map((entry, index) => (
          <li key={index} className="relative">
            <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-card bg-muted-foreground" aria-hidden="true" />
            <div className="flex flex-wrap items-center gap-2">
              <TaskStatusBadge status={entry.status} />
              <span className="text-xs text-muted-foreground">
                {formatDateTime(entry.at)}
                {entry.by ? ' · ' + entry.by.name : ''}
              </span>
            </div>
            {entry.note ? <p className="mt-1 text-[13px] break-words">{entry.note}</p> : null}
          </li>
        ))}
      </ol>
    </section>
  )
}

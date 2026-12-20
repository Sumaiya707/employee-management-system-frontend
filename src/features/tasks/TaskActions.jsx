// The buttons on an open task. Only the actions in task.allowedActions are shown
// (the backend sends them and checks them again on every click).
//
//   Employee  Start work · Update progress · Submit for review
//   Manager   Edit · Mark as completed · Return for changes · Cancel task
//
// Actions that need a reason or a note open a small panel below the buttons
// instead of a second dialog. "Update progress" and "Submit for review" also
// have an upload area for work evidence (TaskFileUploader); their note is required.
// Lowering the progress needs a confirmation and a clear reason.
import { BanIcon, CheckIcon, CirclePlayIcon, Loader2Icon, PencilIcon, RotateCcwIcon, SendIcon, TrendingUpIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/components/FormField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { NativeSelect, Textarea } from '@/components/ui/input'
import { normalizeError } from '@/lib/apiError'
import { fieldA11y } from '@/lib/form'
import { TaskFileUploader } from './TaskFileUploader'
import { useChangeTaskStatusMutation, useUpdateTaskProgressMutation } from './tasksApi'

// 0, 10, 20 ... 100
const PROGRESS_CHOICES = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]

// Lowering the progress needs a reason of at least this many characters (same as the backend).
const LOWER_REASON_MIN = 10

// The panels: their title, the text field's label, whether the text is
// required, its longest length, and the confirm button.
const PANELS = {
  progress: { title: 'Update progress', label: 'What was done?', required: true, maxLength: 1000, button: 'Save progress' },
  submit: { title: 'Submit for review', label: 'Completion note', required: true, maxLength: 500, button: 'Submit work' },
  complete: { title: 'Accept the work', label: 'Note (optional)', required: false, maxLength: 500, button: 'Mark as completed' },
  return: { title: 'Return for changes', label: 'What should be changed?', required: true, maxLength: 500, button: 'Return task' },
  cancel: { title: 'Cancel this task', label: 'Reason for cancelling', required: true, maxLength: 500, button: 'Cancel task' },
}

export function TaskActions({ task, onEdit }) {
  const actions = task.allowedActions
  const [changeStatus, statusState] = useChangeTaskStatusMutation()
  const [updateProgress, progressState] = useUpdateTaskProgressMutation()
  const isWorking = statusState.isLoading || progressState.isLoading

  // Which panel is open (a key of PANELS, or null), and what is typed in it.
  const [panel, setPanel] = useState(null)
  const [text, setText] = useState('')
  const [progress, setProgress] = useState(task.progress)
  const [error, setError] = useState('')
  // From the upload area: the finished files to attach, and whether one is still uploading.
  const [files, setFiles] = useState({ fileIds: [], busy: false })
  // "I confirm the progress goes down" (only when the new progress is lower).
  const [confirmLower, setConfirmLower] = useState(false)

  const hasUploads = (panel === 'progress' || panel === 'submit') && actions.uploadFiles
  const isLowering = panel === 'progress' && Number(progress) < task.progress

  function openPanel(name) {
    setPanel(name)
    setText('')
    setError('')
    setProgress(task.progress)
    setFiles({ fileIds: [], busy: false })
    setConfirmLower(false)
  }

  // Start work: no panel, it happens straight away.
  async function handleStart() {
    try {
      await changeStatus({ id: task.id, action: 'start', body: {} }).unwrap()
      toast.success('Task started')
    } catch (problem) {
      toast.error('Not started', { description: normalizeError(problem).message })
    }
  }

  async function handleConfirm() {
    const details = PANELS[panel]
    if (details.required && text.trim().length < 3) {
      setError(panel === 'progress' || panel === 'submit' ? 'Please explain what was done (at least 3 characters).' : 'Please write a reason (at least 3 characters).')
      return
    }
    if (isLowering && !confirmLower) {
      setError('Please confirm that the progress goes down.')
      return
    }
    if (isLowering && text.trim().length < LOWER_REASON_MIN) {
      setError('Please explain clearly why the progress goes down (at least ' + LOWER_REASON_MIN + ' characters).')
      return
    }
    try {
      if (panel === 'progress') {
        const body = { progress: Number(progress), note: text.trim(), confirmLower: isLowering, fileIds: files.fileIds }
        await updateProgress({ id: task.id, body: body }).unwrap()
        toast.success('Progress updated')
      } else if (panel === 'submit') {
        await changeStatus({ id: task.id, action: 'submit', body: { note: text.trim(), fileIds: files.fileIds } }).unwrap()
        toast.success('Task submitted for review')
      } else if (panel === 'return' || panel === 'cancel') {
        await changeStatus({ id: task.id, action: panel, body: { reason: text.trim() } }).unwrap()
        toast.success(panel === 'return' ? 'Task returned to the employee' : 'Task cancelled')
      } else {
        await changeStatus({ id: task.id, action: panel, body: { note: text.trim() } }).unwrap()
        toast.success('Task completed')
      }
      setPanel(null)
    } catch (problem) {
      const result = normalizeError(problem)
      const fields = result.fieldErrors
      setError(fields.reason || fields.note || fields.progress || fields.fileIds || result.message)
    }
  }

  const hasButtons = actions.start || actions.updateProgress || actions.submit || actions.edit || actions.review || actions.cancel
  if (!hasButtons) {
    return null
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {actions.start ? (
          <Button onClick={handleStart} disabled={isWorking}>
            {statusState.isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <CirclePlayIcon aria-hidden="true" />}
            {task.status === 'returned' ? 'Start the changes' : 'Start work'}
          </Button>
        ) : null}
        {actions.updateProgress ? (
          <Button variant="outline" onClick={() => openPanel('progress')} disabled={isWorking}>
            <TrendingUpIcon aria-hidden="true" />
            Update progress
          </Button>
        ) : null}
        {actions.submit ? (
          <Button onClick={() => openPanel('submit')} disabled={isWorking}>
            <SendIcon aria-hidden="true" />
            Submit for review
          </Button>
        ) : null}
        {actions.review ? (
          <>
            <Button onClick={() => openPanel('complete')} disabled={isWorking}>
              <CheckIcon aria-hidden="true" />
              Mark as completed
            </Button>
            <Button variant="outline" onClick={() => openPanel('return')} disabled={isWorking}>
              <RotateCcwIcon aria-hidden="true" />
              Return for changes
            </Button>
          </>
        ) : null}
        {actions.edit ? (
          <Button variant="outline" onClick={onEdit} disabled={isWorking}>
            <PencilIcon aria-hidden="true" />
            Edit
          </Button>
        ) : null}
        {actions.cancel ? (
          <Button variant="destructive-outline" onClick={() => openPanel('cancel')} disabled={isWorking}>
            <BanIcon aria-hidden="true" />
            Cancel task
          </Button>
        ) : null}
      </div>

      {panel ? (
        <div className="space-y-3 rounded-md border bg-muted/30 p-3">
          <p className="text-sm font-semibold">{PANELS[panel].title}</p>
          {panel === 'progress' ? (
            <FormField id="taskProgress" label="Progress">
              <NativeSelect id="taskProgress" value={progress} onChange={(event) => setProgress(event.target.value)} className="sm:w-40">
                {PROGRESS_CHOICES.map((value) => (
                  <option key={value} value={value}>
                    {value}%
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          ) : null}
          {isLowering ? (
            <Alert variant="warning">
              <p>
                This lowers the progress from {task.progress}% to {progress}%. Explain clearly why in the note below.
              </p>
              <label className="mt-2 flex items-center gap-2 text-[13px] font-medium">
                <input type="checkbox" className="size-4" checked={confirmLower} onChange={(event) => setConfirmLower(event.target.checked)} />
                I confirm that the progress goes down
              </label>
            </Alert>
          ) : null}
          {panel === 'submit' ? <p className="text-[13px] text-muted-foreground">Progress is set to 100%. Describe the finished work; your manager will review it.</p> : null}
          <FormField id="taskPanelText" label={PANELS[panel].label} required={PANELS[panel].required} error={error}>
            <Textarea {...fieldA11y('taskPanelText', error)} rows={2} maxLength={PANELS[panel].maxLength} value={text} onChange={(event) => setText(event.target.value)} />
          </FormField>
          {/* key: switching between the two panels starts the upload area afresh (it reloads the unsaved files). */}
          {hasUploads ? <TaskFileUploader key={panel} taskId={task.id} onChange={setFiles} /> : null}
          {files.busy ? <p className="text-xs text-muted-foreground">Waiting for the uploads to finish…</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setPanel(null)} disabled={isWorking}>
              Back
            </Button>
            <Button size="sm" variant={panel === 'cancel' ? 'destructive' : 'default'} onClick={handleConfirm} disabled={isWorking || files.busy}>
              {isWorking ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
              {PANELS[panel].button}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

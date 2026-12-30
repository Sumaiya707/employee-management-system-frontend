// Main purpose: Shows the action buttons and status update panel for an open task.
// The buttons on an open task. Only the actions in task.allowedActions are shown
// (the backend sends them and checks them again on every click).
//
//   Employee  Update status (Pending · Ongoing · In Review, forward only)
//   Manager   Update status (Completed from In Review · back to Assigned)
//             Return for changes · Edit · Cancel task
//
// "Update status" opens a small panel below the buttons with the stage dropdown:
// all five stages are listed, the ones this user may not choose now are disabled.
// The employee's update has a required note and an upload area for work
// evidence (TaskFileUploader); In Review sends the work to the manager.
// Return and cancel open the same kind of panel, with a required reason.
import { BanIcon, Loader2Icon, PencilIcon, RotateCcwIcon, TrendingUpIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { NativeSelect, Textarea } from '@/components/ui/input'
import { normalizeError } from '@/lib/apiError'
import { fieldA11y } from '@/lib/form'
import { TaskFileUploader } from './TaskFileUploader'
import { TASK_STAGES, TASK_STATUS_LABELS } from './taskLabels'
import { useChangeTaskStatusMutation, useSetTaskStatusMutation } from './tasksApi'

// For each stage of the dropdown: the label of the text field, whether it is
// required, a short hint and the message after saving.
const STAGE_TEXTS = {
  assigned: { label: 'Reason', required: true, hint: 'The task starts again from Assigned. The employee is told.', done: 'Task moved back to Assigned' },
  pending: { label: 'Note', required: true, hint: 'Pending: not started yet, e.g. waiting for something. Say why.', done: 'Task moved to Pending' },
  ongoing: { label: 'What was done?', required: true, hint: '', done: 'Task moved to Ongoing' },
  in_review: { label: 'Completion note', required: true, hint: 'Describe the finished work; your manager will review it.', done: 'Task submitted for review' },
  completed: { label: 'Note (optional)', required: false, hint: 'Accepts the work. The task is then locked.', done: 'Task completed' },
}

// The other panels: their title, the text field's label and the confirm button.
const PANELS = {
  status: { title: 'Update status', button: 'Save status' },
  return: { title: 'Return for changes', label: 'What should be changed?', button: 'Return task' },
  cancel: { title: 'Cancel this task', label: 'Reason for cancelling', button: 'Cancel task' },
}

export function TaskActions({ task, onEdit }) {
  const actions = task.allowedActions
  const [setStatus, setStatusState] = useSetTaskStatusMutation()
  const [changeStatus, changeState] = useChangeTaskStatusMutation()
  const isWorking = setStatusState.isLoading || changeState.isLoading

  // Which panel is open (a key of PANELS, or null), and what is chosen and typed in it.
  const [panel, setPanel] = useState(null)
  const [stage, setStage] = useState(actions.stages[0] || '')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  // From the upload area: the finished files to attach, and whether one is still uploading.
  const [files, setFiles] = useState({ fileIds: [], busy: false })

  const stageText = STAGE_TEXTS[stage]
  const hasUploads = panel === 'status' && actions.uploadFiles

  // Opens a panel with empty input and no uploaded files.
  function openPanel(name) {
    setPanel(name)
    setStage(actions.stages[0] || '')
    setText('')
    setError('')
    setFiles({ fileIds: [], busy: false })
  }

  // Checks the required text, then saves the status or action change.
  async function handleConfirm() {
    const required = panel === 'status' ? stageText.required : true
    if (required && text.trim().length < 3) {
      setError(panel === 'status' && stage !== 'assigned' ? 'Please write a short note (at least 3 characters).' : 'Please write a reason (at least 3 characters).')
      return
    }
    try {
      if (panel === 'status') {
        const body = { status: stage, note: text.trim() }
        if (actions.uploadFiles) {
          body.fileIds = files.fileIds
        }
        await setStatus({ id: task.id, body: body }).unwrap()
        toast.success(stageText.done)
      } else {
        await changeStatus({ id: task.id, action: panel, body: { reason: text.trim() } }).unwrap()
        toast.success(panel === 'return' ? 'Task returned to the employee' : 'Task cancelled')
      }
      setPanel(null)
    } catch (problem) {
      const result = normalizeError(problem)
      const fields = result.fieldErrors
      setError(fields.reason || fields.note || fields.status || fields.fileIds || result.message)
    }
  }

  // Hide the whole area when the user has no actions.
  const hasButtons = actions.stages.length > 0 || actions.return || actions.edit || actions.cancel
  if (!hasButtons) {
    return null
  }

  let fieldLabel = ''
  let fieldRequired = true
  let maxLength = 500
  if (panel === 'status') {
    fieldLabel = stageText.label
    fieldRequired = stageText.required
    maxLength = 1000
  } else if (panel) {
    fieldLabel = PANELS[panel].label
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {actions.stages.length > 0 ? (
          <Button onClick={() => openPanel('status')} disabled={isWorking}>
            <TrendingUpIcon aria-hidden="true" />
            Update status
          </Button>
        ) : null}
        {actions.return ? (
          <Button variant="outline" onClick={() => openPanel('return')} disabled={isWorking}>
            <RotateCcwIcon aria-hidden="true" />
            Return for changes
          </Button>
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
          {panel === 'status' ? (
            <FormField id="taskStage" label="Status">
              <NativeSelect
                id="taskStage"
                value={stage}
                onChange={(event) => {
                  setStage(event.target.value)
                  setError('')
                }}
                className="sm:w-56"
              >
                {TASK_STAGES.map((value) => {
                  const isCurrent = value === task.status
                  return (
                    <option key={value} value={value} disabled={!actions.stages.includes(value)}>
                      {TASK_STATUS_LABELS[value]}
                      {isCurrent ? ' (current)' : ''}
                    </option>
                  )
                })}
              </NativeSelect>
            </FormField>
          ) : null}
          {panel === 'status' && stageText.hint ? <p className="text-[13px] text-muted-foreground">{stageText.hint}</p> : null}
          <FormField id="taskPanelText" label={fieldLabel} required={fieldRequired} error={error}>
            <Textarea {...fieldA11y('taskPanelText', error)} rows={2} maxLength={maxLength} value={text} onChange={(event) => setText(event.target.value)} />
          </FormField>
          {hasUploads ? <TaskFileUploader taskId={task.id} onChange={setFiles} /> : null}
          {files.busy ? <p className="text-xs text-muted-foreground">Waiting for the uploads to finish…</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setPanel(null)} disabled={isWorking}>
              Back
            </Button>
            <Button size="sm" variant={panel === 'cancel' ? 'destructive' : 'default'} onClick={handleConfirm} disabled={isWorking || (hasUploads && files.busy)}>
              {isWorking ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
              {panel === 'status' && stage === 'in_review' ? 'Submit for review' : PANELS[panel].button}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

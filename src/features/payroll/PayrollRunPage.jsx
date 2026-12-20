// One monthly payroll (GET /api/payroll/runs/:id): the totals, every person with
// their problems, and the buttons for the next step.
//   HR / Super Admin (payroll:manage)  calculate again and submit, while it is a draft
//   Super Admin                        approve or return a submitted payroll
import { ArrowLeftIcon, CheckIcon, CircleAlertIcon, EyeIcon, RefreshCwIcon, SendIcon, Undo2Icon } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FormField } from '@/components/FormField'
import { PageHeader } from '@/components/PageHeader'
import { ListToolbar, SearchBox } from '@/components/ListToolbar'
import { EmptyState, ErrorState, LoadingBlock } from '@/components/QueryState'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableCellNote, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { SegmentedTabs } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/useSession'
import { normalizeError } from '@/lib/apiError'
import { fieldA11y } from '@/lib/form'
import { formatDateTime, formatMonth, formatTaka } from '@/lib/format'
import { PaymentsCard } from './PaymentsCard'
import { GROUP_LABELS, HISTORY_LABELS, nextStepText, peopleText } from './payrollLabels'
import { useChangePayrollRunMutation, useGetPayrollRunQuery } from './payrollApi'
import { RunProgress } from './RunProgress'
import { RunStatusBadge } from './RunStatusBadge'

// The question of each confirm dialog.
const CONFIRM_TEXTS = {
  submit: {
    title: 'Submit for approval?',
    description: 'PeopleDesk calculates everything one last time. After that nothing can be changed, unless the Super Admin returns the payroll.',
    button: 'Submit',
    success: 'Payroll submitted for approval',
  },
  return: {
    title: 'Return this payroll?',
    description: 'It goes back for correction and must then be submitted again.',
    button: 'Return',
    success: 'Payroll returned',
  },
  approve: {
    title: 'Approve and finalise?',
    description: 'The payroll is locked for ever and everyone can see their payslip. Later corrections go into a later month.',
    button: 'Approve and finalise',
    success: 'Payroll approved and finalised',
  },
}

// One amount of the summary. sign: "+", "−", "=" or nothing.
function Total({ sign = '', label, value, strong = false }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">
        {sign ? <span className="mr-1 font-semibold">{sign}</span> : null}
        {label}
      </p>
      <p className={strong ? 'mt-1 text-xl font-semibold tabular-nums' : 'mt-1 text-lg tabular-nums'}>{value}</p>
    </div>
  )
}

// Where the payroll stands, and the totals: earned + additions − deductions = net.
function SummaryCard({ run }) {
  const { can, isSuperAdmin } = useSession()
  let earned = 0
  let additions = 0
  for (const line of run.lines) {
    earned = earned + line.earnedSalary
    additions = additions + line.arrearsTotal + line.additionsTotal
  }
  return (
    <Card>
      <div className="flex flex-col gap-3 border-b p-5">
        <RunProgress status={run.status} />
        <p className="text-sm">{nextStepText(run, can('payroll:manage'), isSuperAdmin)}</p>
      </div>
      <div className="grid grid-cols-2 gap-5 p-5 lg:grid-cols-4">
        <Total label="Earned salaries" value={formatTaka(earned)} />
        <Total sign="+" label="Arrears and additions" value={formatTaka(additions)} />
        <Total sign="−" label="Deductions" value={formatTaka(run.totals.deductions)} />
        <Total sign="=" label="Net total" value={formatTaka(run.totals.net)} strong />
      </div>
    </Card>
  )
}

// "OK", the number of problems, or "Please check" when there are only remarks.
function LineCheck({ line }) {
  if (line.issues.length > 0) {
    return <Badge variant="danger">{line.issues.length === 1 ? '1 problem' : line.issues.length + ' problems'}</Badge>
  }
  if (line.warnings.length > 0) {
    return <Badge variant="warning">Please check</Badge>
  }
  return <Badge variant="success">OK</Badge>
}

// The people of the payroll, with a search box and "only people to check".
function PeopleCard({ run }) {
  const [search, setSearch] = useState('')
  // "all" or "check" (people with a problem or a remark).
  const [show, setShow] = useState('all')

  const toCheck = run.lines.filter((line) => line.issues.length > 0 || line.warnings.length > 0)
  let lines = run.lines
  if (show === 'check') {
    lines = toCheck
  }
  if (search) {
    const text = search.toLowerCase()
    lines = lines.filter((line) => line.employeeName.toLowerCase().includes(text) || line.employeeCode.toLowerCase().includes(text))
  }

  return (
    <Card>
      <ListToolbar>
        <SearchBox value={search} onChange={setSearch} placeholder="Search name or ID" label="Search people in this payroll" />
        <SegmentedTabs
          label="People shown"
          size="sm"
          className="col-span-2"
          options={[
            { value: 'all', label: 'Everyone (' + run.lines.length + ')' },
            { value: 'check', label: 'To check (' + toCheck.length + ')' },
          ]}
          value={show}
          onChange={setShow}
        />
      </ListToolbar>
      {lines.length === 0 ? <EmptyState filtered title="Nobody found" text="Try another search, or show everyone." /> : <PeopleTable run={run} lines={lines} />}
    </Card>
  )
}

function PeopleTable({ run, lines }) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>Employee</TableHead>
          <TableHead className="hidden text-right lg:table-cell">Earned</TableHead>
          <TableHead className="hidden text-right lg:table-cell">Additions</TableHead>
          <TableHead className="hidden text-right lg:table-cell">Deductions</TableHead>
          <TableHead className="text-right">Net salary</TableHead>
          <TableHead className="hidden sm:table-cell">Check</TableHead>
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.map((line) => (
          <TableRow key={line.id}>
            <TableCell className="font-medium whitespace-normal">
              {line.employeeName}
              <span className="block text-xs font-normal text-muted-foreground">
                ID {line.employeeCode}
                {line.designation ? ' · ' + line.designation : ''}
              </span>
              <TableCellNote className="font-normal">Earned {formatTaka(line.earnedSalary)}</TableCellNote>
              {/* Phones: the check under the name. */}
              <span className="mt-1 block sm:hidden">
                <LineCheck line={line} />
              </span>
            </TableCell>
            <TableCell className="hidden text-right tabular-nums lg:table-cell">{formatTaka(line.earnedSalary)}</TableCell>
            <TableCell className="hidden text-right tabular-nums lg:table-cell">{formatTaka(line.arrearsTotal + line.additionsTotal)}</TableCell>
            <TableCell className="hidden text-right tabular-nums lg:table-cell">{formatTaka(line.absenceDeduction + line.deductionsTotal)}</TableCell>
            <TableCell className="text-right font-medium tabular-nums">{formatTaka(line.netSalary)}</TableCell>
            <TableCell className="hidden sm:table-cell">
              <LineCheck line={line} />
            </TableCell>
            <TableCell>
              <div className="flex justify-end">
                <Button variant="row" size="sm" asChild>
                  <Link to={'/payroll/' + run.id + '/people/' + line.id}>
                    <EyeIcon aria-hidden="true" />
                    <span className="sr-only lg:not-sr-only">Open</span>
                  </Link>
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

// What happened to the payroll, and who did it.
function HistoryCard({ history }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>History</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-3">
          {history.map((entry) => (
            <li key={entry.action + entry.at} className="text-sm">
              <span className="font-medium">{HISTORY_LABELS[entry.action]}</span>
              <span className="text-muted-foreground">
                {' '}
                by {entry.by} · {formatDateTime(entry.at)}
              </span>
              {entry.note ? <span className="block text-[13px]">“{entry.note}”</span> : null}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

export default function PayrollRunPage() {
  const { runId } = useParams()
  const { can, isSuperAdmin } = useSession()
  const query = useGetPayrollRunQuery(runId)
  const [changeRun, changeState] = useChangePayrollRunMutation()
  // Which confirm dialog is open: "submit", "return", "approve" or null.
  const [confirming, setConfirming] = useState(null)
  const [note, setNote] = useState('')
  const [noteError, setNoteError] = useState(null)
  const [actionError, setActionError] = useState(null)

  const backLink = (
    <Link to="/payroll" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      Payroll
    </Link>
  )

  if (query.isLoading) {
    return (
      <>
        {backLink}
        <LoadingBlock />
      </>
    )
  }
  if (query.isError) {
    return (
      <>
        {backLink}
        <ErrorState error={query.error} onRetry={query.refetch} />
      </>
    )
  }

  const run = query.data
  const canPrepare = can('payroll:manage') && run.isEditable
  const canDecide = isSuperAdmin && run.status === 'submitted'
  // The last time it was returned (the newest entry is the last one).
  const returnedEntry = run.history.filter((entry) => entry.action === 'returned').pop()

  async function recalculate() {
    setActionError(null)
    try {
      await changeRun({ runId: runId, action: 'recalculate' }).unwrap()
      toast.success('Payroll calculated again')
    } catch (error) {
      setActionError(normalizeError(error).message)
    }
  }

  // The button of the open confirm dialog.
  async function runConfirmedAction() {
    let body
    if (confirming === 'return') {
      if (note.trim().length < 3) {
        setNoteError('Write what must be corrected (at least 3 characters)')
        return
      }
      body = { note: note.trim() }
    }
    if (confirming === 'approve') {
      // Exactly the version on this screen; the backend refuses any other one.
      body = { version: run.version }
    }
    setActionError(null)
    try {
      await changeRun({ runId: runId, action: confirming, body: body }).unwrap()
      toast.success(CONFIRM_TEXTS[confirming].success)
      setNote('')
    } catch (error) {
      // Shown at the top of the page, after the dialog closes.
      setActionError(normalizeError(error).message)
    }
    setConfirming(null)
  }

  const actions = (
    <>
      {canPrepare ? (
        <>
          <Button variant="outline" onClick={recalculate} disabled={changeState.isLoading}>
            <RefreshCwIcon aria-hidden="true" />
            Calculate again
          </Button>
          <Button onClick={() => setConfirming('submit')} disabled={changeState.isLoading || run.totals.issues > 0 || run.lines.length === 0}>
            <SendIcon aria-hidden="true" />
            Submit for approval
          </Button>
        </>
      ) : null}
      {canDecide ? (
        <>
          <Button variant="outline" onClick={() => setConfirming('return')} disabled={changeState.isLoading}>
            <Undo2Icon aria-hidden="true" />
            Return
          </Button>
          <Button onClick={() => setConfirming('approve')} disabled={changeState.isLoading}>
            <CheckIcon aria-hidden="true" />
            Approve
          </Button>
        </>
      ) : null}
    </>
  )

  return (
    <>
      <PageHeader title={'Payroll · ' + formatMonth(run.month)} description={GROUP_LABELS[run.group]} badges={<RunStatusBadge status={run.status} />} actions={actions}>
        {backLink}
      </PageHeader>

      <div className="flex flex-col gap-5">
        {actionError ? <Alert variant="danger">{actionError}</Alert> : null}
        {run.status === 'returned' && returnedEntry ? (
          <Alert variant="warning">
            Returned by {returnedEntry.by}: “{returnedEntry.note}”
          </Alert>
        ) : null}
        {canPrepare && run.totals.issues > 0 ? (
          <Alert variant="warning">
            <CircleAlertIcon aria-hidden="true" />
            <span>
              {peopleText(run.totals.issues)} with a problem. Solve every problem before you submit. After changing salaries, leave, attendance or employee
              records, click “Calculate again”.
            </span>
          </Alert>
        ) : null}
        {run.warnings.map((warning) => (
          <Alert key={warning} variant="neutral">
            {warning}
          </Alert>
        ))}

        <SummaryCard run={run} />
        {run.status === 'finalised' ? <PaymentsCard run={run} /> : null}

        {run.lines.length === 0 ? (
          <Card>
            <EmptyState title="Nobody is in this payroll" />
          </Card>
        ) : (
          <PeopleCard run={run} />
        )}
        <HistoryCard history={run.history} />
      </div>

      {confirming ? (
        <ConfirmDialog
          open
          onOpenChange={() => setConfirming(null)}
          title={CONFIRM_TEXTS[confirming].title}
          description={CONFIRM_TEXTS[confirming].description}
          confirmText={CONFIRM_TEXTS[confirming].button}
          isWorking={changeState.isLoading}
          onConfirm={runConfirmedAction}
        >
          {confirming === 'return' ? (
            <FormField id="return-note" label="What must be corrected?" error={noteError} required>
              <Textarea
                rows={3}
                maxLength={300}
                value={note}
                onChange={(event) => {
                  setNote(event.target.value)
                  setNoteError(null)
                }}
                {...fieldA11y('return-note', noteError)}
              />
            </FormField>
          ) : null}
        </ConfirmDialog>
      ) : null}
    </>
  )
}

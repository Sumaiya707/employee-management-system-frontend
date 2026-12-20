// One employee's salary (GET /api/salaries/:employeeId): HR and the Super Admin.
// Shows the current salary and the full history, and lets payroll:manage users
// add a salary change or correct an active record.
// If HR opens an HR staff member's page, the backend answers 403 and the error is shown.
import { ArrowLeftIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/useSession'
import { useGetEmployeeQuery } from '@/features/employees/employeesApi'
import { PersonTabs } from '@/features/employees/PersonTabs'
import { PayrollHistory } from '@/features/payroll/PayrollHistory'
import { fullName } from '@/lib/format'
import { SalaryDetails } from './SalaryDetails'
import { SalaryFormDialog } from './SalaryFormDialog'
import { useGetEmployeeSalaryQuery } from './salariesApi'

function BackLink() {
  return (
    <Link to="/salaries" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      Salaries
    </Link>
  )
}

export default function EmployeeSalaryPage() {
  const { employeeId } = useParams()
  const { can } = useSession()
  // ?view=payroll shows the payroll history; otherwise the salary.
  const [searchParams] = useSearchParams()
  const showPayroll = searchParams.get('view') === 'payroll'
  const canManage = can('payroll:manage')
  const salary = useGetEmployeeSalaryQuery(employeeId)
  // Only for the joining date, which the salary form needs. If it cannot be loaded,
  // the form still works: the backend also checks the joining month.
  const employee = useGetEmployeeQuery(employeeId, { skip: !canManage })
  // The dialog: closed, open for a new salary (correctRecord null), or open for a correction.
  const [dialog, setDialog] = useState({ open: false, correctRecord: null })

  if (salary.isLoading) {
    return (
      <>
        <BackLink />
        <LoadingBlock />
      </>
    )
  }
  if (salary.isError) {
    return (
      <>
        <BackLink />
        <ErrorState error={salary.error} onRetry={salary.refetch} />
      </>
    )
  }

  const details = salary.data
  let joiningDate
  if (employee.data) {
    joiningDate = employee.data.joiningDate
  }
  const hasRecords = details.history.length > 0

  // A new salary change starts from the newest active record, so only the changed
  // amounts need typing. A correction starts from the record being corrected.
  let newestActive = null
  for (const record of details.history) {
    if (newestActive === null && record.status === 'active') {
      newestActive = record
    }
  }
  let startFrom = newestActive
  if (dialog.correctRecord) {
    startFrom = dialog.correctRecord
  }

  let addButton = null
  if (canManage && !showPayroll) {
    addButton = (
      <Button onClick={() => setDialog({ open: true, correctRecord: null })}>
        <PlusIcon aria-hidden="true" />
        {hasRecords ? 'Add salary change' : 'Add initial salary'}
      </Button>
    )
  }

  // Only payroll:manage users get the "Correct" buttons.
  let onCorrect
  if (canManage) {
    onCorrect = (record) => setDialog({ open: true, correctRecord: record })
  }

  return (
    <>
      <PageHeader
        title={fullName(details.employee)}
        documentTitle={'Salary · ' + fullName(details.employee)}
        description={'Employee ID ' + details.employee.employeeCode + (details.employee.designation ? ' · ' + details.employee.designation : '')}
        actions={addButton}
      >
        <BackLink />
      </PageHeader>
      <PersonTabs employeeId={employeeId} current={showPayroll ? 'payroll' : 'salary'} />
      {showPayroll ? <PayrollHistory employeeId={employeeId} /> : <SalaryDetails details={details} onCorrect={onCorrect} />}
      <SalaryFormDialog
        open={dialog.open}
        onOpenChange={(open) => {
          if (!open) {
            setDialog({ open: false, correctRecord: null })
          }
        }}
        employeeId={employeeId}
        joiningDate={joiningDate}
        hasRecords={hasRecords}
        startFrom={startFrom}
        correctRecord={dialog.correctRecord}
      />
    </>
  )
}

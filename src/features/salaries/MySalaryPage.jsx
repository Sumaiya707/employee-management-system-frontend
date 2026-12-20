// My Salary (GET /api/salaries/me): the logged-in person's OWN salary, read-only.
// For Employees, Department Heads and HR staff (everyone with an employee record).
// The backend always uses the account's own employee record, so no other
// person's salary can ever be requested from this page.
import { PageHeader } from '@/components/PageHeader'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { SalaryDetails } from './SalaryDetails'
import { useGetMySalaryQuery } from './salariesApi'

export default function MySalaryPage() {
  const salary = useGetMySalaryQuery()

  let content
  if (salary.isLoading) {
    content = <LoadingBlock />
  } else if (salary.isError) {
    content = <ErrorState error={salary.error} onRetry={salary.refetch} />
  } else {
    // No onCorrect: My Salary is read-only.
    content = <SalaryDetails details={salary.data} />
  }

  return (
    <>
      <PageHeader title="My Salary" description="Your monthly salary and its history. Contact HR if something looks wrong." />
      {content}
    </>
  )
}

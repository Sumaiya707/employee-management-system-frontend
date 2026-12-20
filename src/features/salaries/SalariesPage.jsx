// Salaries list (GET /api/salaries): HR and the Super Admin (payroll:view).
// One row per person with the salary that applies this month. Click a row's
// "Open" button to see the full history and add or correct salary records.
// HR sees only Employees and Department Heads; HR staff salaries are visible to
// the Super Admin only. The backend enforces this, not just this page.
import { ChevronRightIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ListToolbar, SearchBox } from '@/components/ListToolbar'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { EmploymentStatusBadge } from '@/components/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableCellNote, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useSession } from '@/features/auth/useSession'
import { useListParams } from '@/hooks/useListParams'
import { formatDate, formatMonth, formatTaka, fullName, toDateInput } from '@/lib/format'
import { useListSalariesQuery } from './salariesApi'

const DEFAULTS = { search: '' }

// Shown when a person has no salary yet. Someone who has not joined yet does not need one.
function NoSalary({ employee }) {
  // en-CA writes the date as "2026-12-31", so it can be compared with the joining date.
  const today = new Date().toLocaleDateString('en-CA')
  if (toDateInput(employee.joiningDate) > today) {
    return <span className="font-normal text-muted-foreground">Joins on {formatDate(employee.joiningDate)}</span>
  }
  return <Badge variant="warning">Not set</Badge>
}

export default function SalariesPage() {
  const { isSuperAdmin } = useSession()
  const { params, setParam, clear } = useListParams(DEFAULTS)
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)
  const salaries = useListSalariesQuery({ ...params, limit: 15 })
  const filtered = Boolean(params.search)

  function clearFilters() {
    clear(['search'])
    setSearchResetCount((count) => count + 1)
  }

  let description = 'Monthly salaries in Bangladeshi Taka. Open a person to see their salary history or record a change.'
  if (!isSuperAdmin) {
    description = description + ' HR staff salaries are managed by the Super Admin.'
  }

  return (
    <>
      <PageHeader title="Salaries" description={description} />
      <Card>
        <ListToolbar showClear={filtered} onClear={clearFilters}>
          <SearchBox key={searchResetCount} value={params.search} onChange={(value) => setParam('search', value)} placeholder="Search name or Employee ID" label="Search salaries" />
        </ListToolbar>

        {salaries.isLoading ? <LoadingRows /> : null}
        {salaries.isError ? <ErrorState error={salaries.error} onRetry={salaries.refetch} /> : null}
        {salaries.data && salaries.data.items.length === 0 ? (
          <EmptyState filtered={filtered} title={filtered ? 'No matching people' : 'No employees yet'} text={filtered ? 'Try a different search.' : 'Employees will appear here.'} />
        ) : null}
        {salaries.data && salaries.data.items.length > 0 ? (
          <div aria-busy={salaries.isFetching}>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Employee</TableHead>
                  <TableHead className="hidden lg:table-cell">Status</TableHead>
                  <TableHead className="hidden text-right lg:table-cell">Basic</TableHead>
                  <TableHead className="hidden text-right lg:table-cell">Allowances</TableHead>
                  <TableHead className="text-right">Gross salary</TableHead>
                  <TableHead className="hidden lg:table-cell">Since</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className={salaries.isFetching ? 'opacity-60' : undefined}>
                {salaries.data.items.map((row) => (
                  <TableRow key={row.employee.id}>
                    <TableCell className="whitespace-normal font-medium">
                      {fullName(row.employee)}
                      <span className="block text-xs font-normal text-muted-foreground">
                        ID {row.employee.employeeCode}
                        {row.employee.designation ? ' · ' + row.employee.designation : ''}
                      </span>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <EmploymentStatusBadge status={row.employee.employmentStatus} />
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums lg:table-cell">
                      {row.currentSalary ? formatTaka(row.currentSalary.basicSalary) : '—'}
                    </TableCell>
                    {/* The allowances are the rest of the gross salary. */}
                    <TableCell className="hidden text-right tabular-nums lg:table-cell">
                      {row.currentSalary ? formatTaka(row.currentSalary.grossSalary - row.currentSalary.basicSalary) : '—'}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {row.currentSalary ? formatTaka(row.currentSalary.grossSalary) : <NoSalary employee={row.employee} />}
                      {row.currentSalary ? <TableCellNote className="font-normal">Since {formatMonth(row.currentSalary.effectiveMonth)}</TableCellNote> : null}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{row.currentSalary ? formatMonth(row.currentSalary.effectiveMonth) : '—'}</TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <Button variant="row" size="sm" asChild>
                          <Link to={'/salaries/' + row.employee.id}>
                            <span className="sr-only lg:not-sr-only">Open</span>
                            <ChevronRightIcon aria-hidden="true" />
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination meta={salaries.data.meta} onPageChange={(page) => setParam('page', page)} isFetching={salaries.isFetching} />
          </div>
        ) : null}
      </Card>
    </>
  )
}

// Task Management: /tasks and /my-tasks
//
// One page, three views (the backend checks the same rules on every request):
//   Employee           /tasks     My Tasks: their own tasks
//   Department Head    /tasks     Team Tasks: their team's tasks (create, review)
//                      /my-tasks  My Tasks: tasks assigned to them (personal)
//   HR, Super Admin    /tasks     Task Management: every task (create, review)
//
// The filters live in the address bar (?status=&priority=&deadline=...), so a
// notification link like /tasks?view=mine&open=<id> opens the right task.
//
// Layout, top to bottom:
//   header         title and short description; storage status (Super Admin, HR)
//                  and Create task (managers) on the right
//   summary        overview (open tasks, completion, status bar) + "needs attention"
//   list card      status tabs with Clear / List-Cards switch / Filters in the same
//                  row → filter panel (collapsible) → column titles and task rows,
//                  or a grid of task cards → pages
//
// The page always opens in the card view; the List / Cards switch changes it
// until the page is left.
import { InboxIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import { Pagination } from '@/components/Pagination'
import { EmptyState, ErrorState, LoadingRows } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSession } from '@/features/auth/useSession'
import { useListDepartmentsQuery } from '@/features/departments/departmentsApi'
import { fullName } from '@/lib/format'
import { cn } from '@/lib/utils'
import { TASK_PRIORITY_LABELS } from './taskLabels'
import { TaskCard, TaskGridCard, TaskListHeader } from './TaskCard'
import { TaskDetailsDialog } from './TaskDetailsDialog'
import { TaskFilterBar, TaskFilterPanel } from './TaskFilters'
import { TaskFormDialog } from './TaskFormDialog'
import { TaskPageHeader } from './TaskPageHeader'
import { TaskStatusTabs } from './TaskStatusTabs'
import { TaskSummaryStrip } from './TaskSummaryStrip'
import { useGetTaskSummaryQuery, useListTaskAssigneesQuery, useListTasksQuery } from './tasksApi'

const PAGE_SIZE = 12

const PRIORITY_OPTIONS = [{ value: '', label: 'Any priority' }]
for (const key of Object.keys(TASK_PRIORITY_LABELS)) {
  PRIORITY_OPTIONS.push({ value: key, label: TASK_PRIORITY_LABELS[key] })
}

const DEADLINE_OPTIONS = [
  { value: '', label: 'Any deadline' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'due_soon', label: 'Due today or tomorrow' },
]

export default function TasksPage({ personal = false }) {
  const { user, isSuperAdmin } = useSession()
  const [searchParams, setSearchParams] = useSearchParams()
  const [isCreating, setIsCreating] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [layout, setLayout] = useState('cards')
  // Used as the search box key: "Clear filters" adds 1, which gives a fresh, empty box.
  const [searchResetCount, setSearchResetCount] = useState(0)

  const roleKey = user.role.key
  const isCompanyManager = isSuperAdmin || roleKey === 'hr'
  const isHead = roleKey === 'department_head'

  // "mine" = tasks assigned to me, "team" = tasks I manage.
  let view = 'mine'
  if ((isCompanyManager || isHead) && !personal) {
    view = 'team'
  }
  const isMine = view === 'mine'

  // The filters from the address bar.
  const status = searchParams.get('status') || 'open'
  const priority = searchParams.get('priority') || ''
  const deadline = searchParams.get('deadline') || ''
  const employeeId = searchParams.get('employeeId') || ''
  const departmentId = searchParams.get('departmentId') || ''
  const search = searchParams.get('search') || ''
  const page = Number(searchParams.get('page') || '1')
  const openTaskId = searchParams.get('open')

  // Extra filters only for the manager's list (department: only HR and Super Admin).
  const showEmployeeFilter = !isMine
  const showDepartmentFilter = !isMine && isCompanyManager

  // The filter panel starts open when a filter from it is already in use (e.g. a shared link).
  const panelFilterCount = [priority, deadline, employeeId, departmentId].filter((value) => value !== '').length
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(panelFilterCount > 0)

  const scopeParams = { view: view, employeeId: employeeId, departmentId: departmentId }
  const summary = useGetTaskSummaryQuery(scopeParams)
  const tasks = useListTasksQuery({
    view: view,
    status: status === 'all' ? '' : status,
    priority: priority,
    deadline: deadline,
    employeeId: employeeId,
    departmentId: departmentId,
    search: search,
    page: page,
    limit: PAGE_SIZE,
  })
  const assignees = useListTaskAssigneesQuery(undefined, { skip: isMine })
  const departments = useListDepartmentsQuery({ limit: 100 }, { skip: !showDepartmentFilter })

  // A Department Head who opens a link to their OWN task on /tasks goes to /my-tasks.
  if (isHead && !personal && searchParams.get('view') === 'mine') {
    let target = '/my-tasks'
    if (openTaskId) {
      target = target + '?open=' + openTaskId
    }
    return <Navigate to={target} replace />
  }

  // Changes one filter in the address bar and goes back to page 1.
  function setFilter(name, value) {
    const next = new URLSearchParams(searchParams)
    if (value) {
      next.set(name, value)
    } else {
      next.delete(name)
    }
    next.delete('page')
    setSearchParams(next)
  }

  // A summary chip sets the status and the deadline filter together.
  function pickSummary(nextStatus, nextDeadline) {
    const next = new URLSearchParams(searchParams)
    next.set('status', nextStatus)
    if (nextDeadline) {
      next.set('deadline', nextDeadline)
    } else {
      next.delete('deadline')
    }
    next.delete('page')
    setSearchParams(next)
  }

  function setPage(nextPage) {
    const next = new URLSearchParams(searchParams)
    next.set('page', String(nextPage))
    setSearchParams(next)
  }

  // Opening and closing a task is also kept in the address bar (?open=<id>).
  function openTask(id) {
    const next = new URLSearchParams(searchParams)
    next.set('open', id)
    setSearchParams(next)
  }

  function closeTask() {
    const next = new URLSearchParams(searchParams)
    next.delete('open')
    next.delete('view')
    setSearchParams(next)
  }

  function clearFilters() {
    setSearchParams({})
    setSearchResetCount((count) => count + 1)
  }

  // The page title and description for each view.
  let title = 'My Tasks'
  let description = 'Work assigned to you. Open a task to move it through its stages and submit it for review.'
  if (!isMine && isHead) {
    title = 'Team Tasks'
    description = 'Give work to your team, follow each stage and review what they submit.'
  } else if (!isMine) {
    title = 'Task Management'
    description = 'Assign work to employees, follow each stage and review the tasks in review.'
  }

  // The choices for the employee and department filters.
  const employeeOptions = [{ value: '', label: 'All employees' }]
  if (assignees.data) {
    for (const person of assignees.data) {
      employeeOptions.push({ value: person.id, label: fullName(person) })
    }
  }
  const departmentOptions = [{ value: '', label: 'All departments' }]
  if (departments.data) {
    for (const department of departments.data.items) {
      departmentOptions.push({ value: department.id, label: department.name })
    }
  }

  const hasFilters = status !== 'open' || priority !== '' || deadline !== '' || employeeId !== '' || departmentId !== '' || search !== ''

  // The filters in the collapsible panel (employee and department only where allowed).
  const panelFilters = [
    { id: 'taskPriority', label: 'Priority', value: priority, options: PRIORITY_OPTIONS, onChange: (value) => setFilter('priority', value) },
    { id: 'taskDeadline', label: 'Deadline', value: deadline, options: DEADLINE_OPTIONS, onChange: (value) => setFilter('deadline', value) },
  ]
  if (showEmployeeFilter) {
    panelFilters.push({ id: 'taskEmployee', label: 'Employee', value: employeeId, options: employeeOptions, onChange: (value) => setFilter('employeeId', value) })
  }
  if (showDepartmentFilter) {
    panelFilters.push({ id: 'taskDepartment', label: 'Department', value: departmentId, options: departmentOptions, onChange: (value) => setFilter('departmentId', value) })
  }


  // The list part: loading, error, empty or the task cards.
  let listContent
  if (tasks.isLoading) {
    listContent = <LoadingRows rows={5} />
  } else if (tasks.isError) {
    listContent = <ErrorState error={tasks.error} onRetry={tasks.refetch} />
  } else if (tasks.data.items.length === 0) {
    let emptyText = isMine ? 'When a manager gives you a task, it appears here.' : 'Tasks you create appear here.'
    if (hasFilters) {
      emptyText = 'No tasks match these filters.'
    }
    listContent = <EmptyState title="No tasks" text={emptyText} filtered={hasFilters} />
  } else if (layout === 'cards') {
    listContent = (
      <ul className={cn('grid gap-4 bg-muted/30 p-4 transition-opacity sm:grid-cols-2 sm:p-5 lg:grid-cols-3 xl:grid-cols-4', tasks.isFetching && 'opacity-60')}>
        {tasks.data.items.map((task) => (
          <TaskGridCard key={task.id} task={task} showEmployee={!isMine} onOpen={() => openTask(task.id)} />
        ))}
      </ul>
    )
  } else {
    listContent = (
      <div className={cn('transition-opacity', tasks.isFetching && 'opacity-60')}>
        <TaskListHeader showEmployee={!isMine} />
        <ul className="divide-y">
          {tasks.data.items.map((task) => (
            <TaskCard key={task.id} task={task} showEmployee={!isMine} onOpen={() => openTask(task.id)} />
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <TaskPageHeader
        title={title}
        description={description}
        actions={
          !isMine ? (
            <>
              <Button onClick={() => setIsCreating(true)}>
                <PlusIcon aria-hidden="true" />
                Create task
              </Button>
            </>
          ) : null
        }
      />

      <TaskSummaryStrip summary={summary.data || null} isMine={isMine} filters={{ status: status, deadline: deadline }} onPick={pickSummary} />

      <Card className="overflow-hidden">
        <div className="flex flex-col border-b sm:flex-row sm:items-center">
          <TaskStatusTabs value={status} summary={summary.data || null} isMine={isMine} onChange={(value) => setFilter('status', value)} />
          <TaskFilterBar
            isOpen={isFilterPanelOpen}
            onToggle={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
            activeCount={panelFilterCount}
            showClear={hasFilters}
            onClear={clearFilters}
            layout={layout}
            onLayoutChange={setLayout}
            search={search}
            onSearchChange={(value) => setFilter('search', value)}
            searchResetCount={searchResetCount}
          />
        </div>
        <TaskFilterPanel filters={panelFilters} isOpen={isFilterPanelOpen} />

        {listContent}

        {tasks.data ? <Pagination meta={tasks.data.meta} onPageChange={setPage} isFetching={tasks.isFetching} /> : null}
      </Card>

      {isMine ? (
        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <InboxIcon className="size-3.5" aria-hidden="true" />
          You get a notification when a task is assigned, due soon, overdue or returned.
        </p>
      ) : null}

      {openTaskId && !editingTask ? <TaskDetailsDialog key={openTaskId} taskId={openTaskId} onEdit={(task) => setEditingTask(task)} onClose={closeTask} /> : null}
      {editingTask ? <TaskFormDialog task={editingTask} onClose={() => setEditingTask(null)} /> : null}
      {isCreating ? <TaskFormDialog onClose={() => setIsCreating(false)} /> : null}
    </div>
  )
}

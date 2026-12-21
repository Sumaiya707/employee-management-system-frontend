// One report in a list; the whole row opens it. Used by My Reports and by HR's
// Workplace Reports list.
//   to         the address of the report's detail page
//   priority   HR's priority, or null on the employee's list
//   extra      what is shown after the date: the reporter (HR) or how it was sent (employee)
import { ChevronRightIcon, MessageSquareIcon, SirenIcon } from 'lucide-react'
import { Link } from 'react-router'
import { CategoryIcon, PriorityBadge, StatusBadge } from './ReportStatus'
import { reportHeading, reportReference, submittedDay } from './reportOptions'

export function ReportListItem({ report, to, priority, extra }) {
  const messageCount = report.messages.length

  return (
    <li>
      <Link
        to={to}
        className="flex items-start gap-3 px-4 py-4 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:items-center sm:gap-4 sm:px-5"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground" aria-hidden="true">
          <CategoryIcon category={report.category} className="size-4" />
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-6">
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-sm font-medium text-foreground">{reportHeading(report)}</span>
              {/* Still open and someone may be in danger: easy to spot in the list */}
              {report.immediateDanger && report.status !== 'resolved' ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-danger">
                  <SirenIcon className="size-3.5" aria-hidden="true" />
                  Immediate danger
                </span>
              ) : null}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
              <span>{submittedDay(report)}</span>
              <span className="font-mono text-xs tracking-wide" title="Report reference">
                #{reportReference(report)}
              </span>
              {extra}
              {messageCount > 0 ? (
                <span className="inline-flex items-center gap-1">
                  <MessageSquareIcon className="size-3.5" aria-hidden="true" />
                  {messageCount === 1 ? '1 message' : messageCount + ' messages'}
                </span>
              ) : null}
            </span>
          </span>

          <span className="flex shrink-0 flex-wrap items-center gap-2">
            {priority ? <PriorityBadge priority={priority} /> : null}
            <StatusBadge report={report} />
          </span>
        </span>

        <span className="flex w-12 shrink-0 justify-end">
          <ChevronRightIcon className="mt-2.5 size-4 shrink-0 text-muted-foreground sm:mt-0" aria-hidden="true" />
        </span>
      </Link>
    </li>
  )
}

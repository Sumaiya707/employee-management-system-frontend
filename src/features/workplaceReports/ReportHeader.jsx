// The top of a report's detail page, the same for the employee and for HR:
//   back link, category icon and title, submitted date, short reference,
//   status badge, priority badge (HR only) and the page's buttons.
//   backTo / backText  where the back link goes ('/my-reports' or '/workplace-reports')
//   priority           HR's priority, or null on the employee's page
//   actions            the page's buttons (Edit, Delete, ...), or null
import { ArrowLeftIcon, CalendarIcon, HashIcon } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { CategoryIcon, PriorityBadge, StatusBadge } from './ReportStatus'
import { reportHeading, reportReference, submittedText } from './reportOptions'

export function BackLink({ to, text }) {
  return (
    <Link to={to} className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      {text}
    </Link>
  )
}

export function ReportHeader({ report, backTo, backText, priority, actions }) {
  // Submitted date and the reference, on one line under the title
  const description = (
    <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <span className="inline-flex items-center gap-1.5">
        <CalendarIcon className="size-3.5" aria-hidden="true" />
        {submittedText(report)}
      </span>
      <span className="inline-flex items-center gap-1" title="Report reference: the end of the report's ID">
        <HashIcon className="size-3.5" aria-hidden="true" />
        <span className="sr-only">Reference </span>
        <span className="font-mono tracking-wide">{reportReference(report)}</span>
      </span>
    </span>
  )

  return (
    <PageHeader
      title={reportHeading(report)}
      description={description}
      avatar={
        <span className="flex size-11 shrink-0 items-center justify-center self-start rounded-lg bg-accent-soft text-accent-soft-foreground" aria-hidden="true">
          <CategoryIcon category={report.category} className="size-5" />
        </span>
      }
      badges={
        <>
          <StatusBadge report={report} />
          {priority ? <PriorityBadge priority={priority} /> : null}
        </>
      }
      actions={actions}
    >
      <BackLink to={backTo} text={backText} />
    </PageHeader>
  )
}

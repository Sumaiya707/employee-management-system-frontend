// Main purpose: Provide an Export button that downloads the current report as CSV or PDF.
// One "Export" button with a small menu: "Export as CSV" and "Export as PDF".
// The report is downloaded with the page's current filters.
//   path      the export address without the format, e.g. '/attendance/export'
//   params    the current filters (page and limit are left out: the export has ALL matching rows)
//   fileName  e.g. 'attendance-report' (the server normally sends the full name)
//   disabled  true while the filters are not valid
//   label     optional button text, e.g. 'Export leave requests' (default: 'Export')
// The backend decides what may be exported; this button only asks for it.
import { ChevronDownIcon, DownloadIcon, FileSpreadsheetIcon, FileTextIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { downloadReport } from '@/lib/download'

export function ExportButtons({ path, params, fileName, disabled = false, label = 'Export' }) {
  // The format being downloaded now ('csv' or 'pdf'), or null.
  const [busyFormat, setBusyFormat] = useState(null)

  // The filters without page and limit.
  const filters = {}
  for (const [key, value] of Object.entries(params || {})) {
    if (key !== 'page' && key !== 'limit') {
      filters[key] = value
    }
  }

  // Download the chosen format and show a success or error message.
  async function download(format) {
    setBusyFormat(format)
    try {
      await downloadReport(path + '/' + format, filters, fileName + '.' + format)
      toast.success(format.toUpperCase() + ' report downloaded')
    } catch (error) {
      toast.error('Report not downloaded', { description: error.message })
    } finally {
      setBusyFormat(null)
    }
  }

  // The button text: the label ("Export" unless the page gives another), or
  // "Preparing CSV…" / "Preparing PDF…" while a file is being made.
  let buttonText = label
  if (busyFormat !== null) {
    buttonText = 'Preparing ' + busyFormat.toUpperCase() + '…'
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled || busyFormat !== null}>
          <DownloadIcon aria-hidden="true" />
          {buttonText}
          <ChevronDownIcon aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-44">
        <DropdownMenuItem onSelect={() => download('csv')}>
          <FileSpreadsheetIcon aria-hidden="true" />
          Export as CSV
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => download('pdf')}>
          <FileTextIcon aria-hidden="true" />
          Export as PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

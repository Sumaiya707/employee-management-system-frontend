// Main purpose: Export button দিয়ে current report CSV অথবা PDF হিসেবে download করে।
import { ChevronDownIcon, DownloadIcon, FileSpreadsheetIcon, FileTextIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { downloadReport } from '@/lib/download'

// ********** EXPORT BUTTON COMPONENT START **********

export function ExportButtons({ path, params, fileName, disabled = false, label = 'Export' }) {

  // Download চলার সময় কোন format তৈরি হচ্ছে সেটা রাখে।
  const [busyFormat, setBusyFormat] = useState(null)

  // ********** FILTER DATA PREPARE START **********

  // Current filters থেকে page এবং limit বাদ দেয়।
  // কারণ export করার সময় সব matching records download হবে।
  const filters = {}

  for (const [key, value] of Object.entries(params || {})) {
    if (key !== 'page' && key !== 'limit') {
      filters[key] = value
    }
  }

  // ********** DOWNLOAD FUNCTION START **********

  // User CSV অথবা PDF select করলে এই function কাজ করে************************।
  async function download(format) {

    // Download শুরু হলে selected format state-এ রাখে।
    setBusyFormat(format)

    try {

      // Backend export API-তে request পাঠিয়ে file download করে।
      // Example: /attendance/export/csv অথবা /attendance/export/pdf
      await downloadReport(
        path + '/' + format,
        filters,
        fileName + '.' + format
      )

      // Download successful হলে success message দেখায়।
      toast.success(format.toUpperCase() + ' report downloaded')

    } catch (error) {

      // Download fail হলে error message দেখায়।
      toast.error('Report not downloaded', {
        description: error.message
      })

    } finally {

      // Download শেষ হলে loading state বন্ধ করে।
      setBusyFormat(null)
    }
  }
  // ********** BUTTON TEXT CONTROL START **********

  // Normally button-এ Export লেখা দেখায়।
  let buttonText = label

  // Download চললে Preparing CSV অথবা Preparing PDF দেখায়।
  if (busyFormat !== null) {
    buttonText = 'Preparing ' + busyFormat.toUpperCase() + '…'
  }
  // ********** EXPORT MENU UI START ************************

  return (
    <DropdownMenu>

      {/* Export button এবং dropdown menu trigger। */}
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled || busyFormat !== null}
        >
          <DownloadIcon aria-hidden="true" />

          {buttonText}

          <ChevronDownIcon aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>

      {/* User কোন format-এ export করবে সেটা select করে। */}
      <DropdownMenuContent className="w-44">

        {/* CSV select করলে CSV download function চালায়। */}
        <DropdownMenuItem onSelect={() => download('csv')}>
          <FileSpreadsheetIcon aria-hidden="true" />
          Export as CSV
        </DropdownMenuItem>

        {/* PDF select করলে PDF download function চালায়। */}
        <DropdownMenuItem onSelect={() => download('pdf')}>
          <FileTextIcon aria-hidden="true" />
          Export as PDF
        </DropdownMenuItem>

      </DropdownMenuContent>
    </DropdownMenu>
  )
}
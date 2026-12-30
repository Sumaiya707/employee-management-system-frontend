// Main purpose: Toggle the leave balance table open or closed at the top of My Leave.
// The top of My Leave: the full balance table on demand.
import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { LeaveBalanceTable } from './LeaveBalanceTable'

export function MyLeaveSummary() {
  // The balance table starts hidden and opens when the user clicks the button.
  const [showBalance, setShowBalance] = useState(false)

  return (
    <section className="mb-6" aria-label="Leave summary">
      {/* Toggle the balance table visibility. */}
      <Button variant="outline" className="w-full sm:w-auto" aria-expanded={showBalance} onClick={() => setShowBalance(!showBalance)}>
        {showBalance ? <ChevronUpIcon aria-hidden="true" /> : <ChevronDownIcon aria-hidden="true" />}
        {showBalance ? 'Hide Leave Balance' : 'View Leave Balance'}
      </Button>
      {showBalance ? (
        <div className="mt-4">
          <LeaveBalanceTable showExport />
        </div>
      ) : null}
    </section>
  )
}

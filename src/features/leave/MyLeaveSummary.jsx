// The top of My Leave: the full balance table on demand.
import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { LeaveBalanceTable } from './LeaveBalanceTable'

export function MyLeaveSummary() {
  const [showBalance, setShowBalance] = useState(false)

  return (
    <section className="mb-6" aria-label="Leave summary">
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

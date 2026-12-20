// AI Tasks page: /ai-tasks
//
// The AI PREPARES real work and the user CONFIRMS it. Nothing changes before
// that, and the backend checks permissions and records again at that moment.
//
//   Employee          Fix my attendance (correction requests to HR)
//   Department Head   Team follow-ups (reminders to their own team) + Fix my attendance
//   HR                Correction requests to review + Follow-ups + Fix my attendance
//   Super Admin       Correction requests to review + Follow-ups
//
// Layout: header with a slim metrics bar (pending reviews, attendance follow-ups,
// incomplete profiles), then Pending decisions, Employee follow-ups and Fix my
// attendance.
import { PageHeader } from '@/components/PageHeader'
import { useSession } from '@/features/auth/useSession'
import { dataScope, hasPermission } from '@/lib/permissions'
import { AiTasksSummary } from './AiTasksSummary'
import { CorrectionReviewSection } from './CorrectionReviewSection'
import { FixAttendanceSection } from './FixAttendanceSection'
import { FollowUpSection } from './FollowUpSection'

export default function AiTasksPage() {
  const { user, isSuperAdmin } = useSession()
  const scope = dataScope(user)

  // Which sections this user gets (the backend checks the same rules again).
  const canReview = scope === 'all' && hasPermission(user, 'attendance:manage')
  const canFollowUp = (scope === 'all' || scope === 'department') && hasPermission(user, 'attendance:view')
  const canFixOwn = !isSuperAdmin && hasPermission(user, 'attendance:clock')

  return (
    <div className="mx-auto w-full max-w-[1100px]">
      <PageHeader title="AI Tasks" description="Review employee requests and manage important follow-ups." />

      <AiTasksSummary canReview={canReview} canFollowUp={canFollowUp} />

      <div className="space-y-10">
        {canReview ? <CorrectionReviewSection /> : null}
        {canFollowUp ? <FollowUpSection /> : null}
        {canFixOwn ? <FixAttendanceSection /> : null}
      </div>
    </div>
  )
}

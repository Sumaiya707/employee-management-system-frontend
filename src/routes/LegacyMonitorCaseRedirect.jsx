// Old AI Monitor case links (/ai-monitor/:caseId) open the same case in the
// AI Work Coordinator. Kept out of router.jsx so the router file only exports
// the router (React Fast Refresh lint rule).
import { Navigate, useParams } from 'react-router'

export default function LegacyMonitorCaseRedirect() {
  const { caseId } = useParams()
  return <Navigate to={'/ai-work-coordinator/' + caseId} replace />
}

// Main purpose: Return the logged-in user's own employee record with loading and availability flags.
import { useSession } from '@/features/auth/useSession'
import { useGetProfileQuery } from './profileApi'

// The logged-in user's own employee record (or null), from GET /api/profile.
// Clocking in and requesting leave need an employee record, which HR and
// Super Admin accounts do not have, so self-service actions use this check
// instead of guessing from the role name.
export function useOwnEmployee() {
  const { can } = useSession()
  // Load the profile only when the user is allowed to view it.
  const allowed = can('profile:view')
  const profile = useGetProfileQuery(undefined, { skip: !allowed })
  // Expose the employee record with clear loading and known states.
  return {
    employee: profile.data ? profile.data.employee : null,
    isLoading: allowed && profile.isLoading,
    known: !allowed || profile.isSuccess,
  }
}

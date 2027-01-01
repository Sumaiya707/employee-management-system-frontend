// Main purpose: Logged-in user-এর নিজের Employee record আছে কি না check করে এবং loading ও availability status return করে.

// ********** IMPORTS: User permission check এবং নিজের profile data load করার জন্য **********
import { useSession } from '@/features/auth/useSession'
import { useGetProfileQuery } from './profileApi'

// ********** CUSTOM HOOK: Logged-in user-এর নিজের Employee record বের করে **********
// GET /api/profile থেকে logged-in user's Employee record অথবা null পাওয়া যায়।
// Clock-in এবং Leave request-এর জন্য Employee record প্রয়োজন।
// HR এবং Super Admin-এর Employee record না থাকায় এই check ব্যবহার করা হয়।
export function useOwnEmployee() {

  // Logged-in user-এর permission check করার জন্য can function নেয়।
  const { can } = useSession()

  // ********** PERMISSION CHECK: User নিজের profile দেখতে পারবে কি না check করে **********
  const allowed = can('profile:view')

  // Permission থাকলে GET /api/profile request পাঠায়।
  // Permission না থাকলে skip: !allowed-এর কারণে API request পাঠায় না।
  const profile = useGetProfileQuery(undefined, { skip: !allowed })

  // ********** RETURN VALUES: Employee record এবং loading status অন্য component-কে দেয় **********
  return {
    // Profile data পাওয়া গেলে Employee record দেয়, না থাকলে null দেয়।
    employee: profile.data ? profile.data.employee : null,

    // Permission আছে এবং profile load হচ্ছে — এই দুই শর্ত পূরণ হলে true দেয়।
    isLoading: allowed && profile.isLoading,

    // Permission না থাকলে অথবা profile successfully load হলে true দেয়।
    // অর্থাৎ Employee record আছে কি না, সেই তথ্য এখন জানা গেছে।
    known: !allowed || profile.isSuccess,
  }
}
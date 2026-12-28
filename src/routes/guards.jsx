// This file checks whether a user is allowed to open a page.
// The backend also checks access to keep the system secure.

import { Loader2Icon, RefreshCwIcon, WifiOffIcon } from 'lucide-react' // Imports icons for loading, retrying, and connection problems.
import { Suspense } from 'react' // Shows a loading screen while a page is loading.
import { useDispatch } from 'react-redux' // Allows this file to send an action to Redux.
import { Navigate, Outlet, useLocation } from 'react-router' // Navigate changes the page, Outlet shows child pages, and useLocation gets the current URL.
import { BrandMark } from '@/components/BrandMark' // Imports the PeopleDesk brand logo.
import { Button } from '@/components/ui/button'    // Imports the button used on the page.
import { homePathFor } from '@/config/navigation' // Finds the correct home page for the logged-in user.
import { useGetMeQuery } from '@/features/auth/authApi'        // Gets the current user's information from the backend.
import { retrySessionCheck } from '@/features/auth/authSlice' // Imports the action used to check the session again.
import { useSession } from '@/features/auth/useSession'      // Gets the user's login status and information.
import { ForbiddenPage } from '@/pages/StatusPages'         // Imports the page shown when a user has no permission.

// Creates a common full-screen message layout.
function FullPageMessage({ children }) { // Receives the content that will appear inside the screen.
  return <div className="flex min-h-svh flex-col items-center justify-center gap-5 bg-background px-4 text-center">{children}</div> // Shows the content in the center of the screen.
}

// Checks the login session when the application starts.
export function SessionGate() {
  const dispatch = useDispatch() // Gets the Redux function used to send actions.
  const { status } = useSession() // Gets the current login status.
  const me = useGetMeQuery(undefined, { skip: status === 'guest', refetchOnFocus: true }) // Gets the current user's information; skips the request for guests and checks again when the window gets focus.

  // If the system is still checking the login session.
  if (status === 'checking') {
    return (
      <FullPageMessage> {/* Shows a full-screen loading message. */}
        <BrandMark /> {/* Displays the PeopleDesk logo. */}
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status"> {/* Shows the session checking message. */}
          <Loader2Icon className="size-4 animate-spin" aria-hidden="true" /> {/* Displays a spinning loading icon. */}
          Checking your session… {/* Tells the user that login status is being checked. */}
        </p>
      </FullPageMessage>
    )
  }

  // If the server cannot be reached.
  if (status === 'unreachable') {
    return (
      <FullPageMessage> {/* Shows the connection error screen. */}
        <BrandMark /> {/* Displays the PeopleDesk logo. */}
        <div role="alert" className="max-w-sm"> {/* Shows the error message. */}
          <WifiOffIcon className="mx-auto mb-3 size-6 text-muted-foreground" aria-hidden="true" /> {/* Displays the no-internet icon. */}
          <p className="font-medium">The server cannot be reached</p> {/* Tells the user that the server cannot be reached. */}
          <p className="mt-1 text-sm text-muted-foreground">PeopleDesk could not contact the server. Check your connection, or try again in a moment.</p> {/* Explains what the user can do. */}
        </div>
        <Button
          variant="outline" // Gives the button an outline style.
          onClick={() => { // Runs these actions when the user clicks Try again.
            dispatch(retrySessionCheck()) // Starts checking the login session again.
            me.refetch() // Sends the user information request to the backend again.
          }}
        >
          <RefreshCwIcon aria-hidden="true" /> {/* Displays the retry icon. */}
          Try again {/* Button text. */}
        </Button>
      </FullPageMessage>
    )
  }

  // If the session check is finished, show the requested page.
  return (
    <Suspense
      fallback={
        <FullPageMessage> {/* Shows this screen while a page is loading. */}
          <Loader2Icon className="size-5 animate-spin text-muted-foreground" aria-label="Loading" /> {/* Displays a loading icon. */}
        </FullPageMessage>
      }
    >
      <Outlet /> {/* Displays the page that matches the current URL. */}
    </Suspense>
  )
}

// Allows only logged-in users to open the pages below.
export function RequireAuth() {
  const { status, user } = useSession()   // Gets the login status and user information.
  const location = useLocation()         // Gets the current page URL.

  if (status !== 'authenticated') {     // Checks whether the user is not logged in.
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} /> // Sends the user to Login and saves the page they wanted to visit.
  }
  if (user.mustChangePassword && location.pathname !== '/change-password') { // Checks whether the user must change their password.
    return <Navigate to="/change-password" replace />          // Sends the user to the password change page.
  }
  return <Outlet />             // Shows the requested page if the user passes both checks.
}

// Prevents logged-in users from staying on the login page.
export function GuestOnly({ children }) {
  const { status, user } = useSession()      // Gets the user's login status and information.
  const location = useLocation()             // Gets the current URL and any saved page information.

  if (status === 'authenticated') {          // Checks whether the user is already logged in.
    if (user.mustChangePassword) {           // Checks whether the user must change their password.
      return <Navigate to="/change-password" replace />    // Sends the user to change their password first.
    }
    const from = location.state && location.state.from    // Gets the page the user wanted to visit before login.
    return <Navigate to={from && from !== '/login' ? from : homePathFor(user)} replace /> // Sends the user to the saved page or their correct home page.
  }
  return children        // Shows the login page if the user is not logged in.
}

// Checks whether the user has permission to open a page.
export function RequirePermission({ permission, children }) {
  const { can } = useSession()          // Gets the function that checks user permissions.
  if (!can(permission)) {              // Checks whether the user does not have the required permission.
    return <ForbiddenPage />          // Shows the access denied page.
  }
  return children                    // Shows the requested page if the user has permission.
}

// Allows only the Super Admin to open this page.
export function RequireSuperAdmin({ children }) {
  const { isSuperAdmin } = useSession() // Checks whether the current user is Super Admin.
  if (!isSuperAdmin) {                 // Checks whether the user is not Super Admin.
    return <ForbiddenPage />          // Shows the access denied page.
  }
  return children // Shows the page if the user is Super Admin.
}

// Allows only users with the selected roles to open a page.
export function RequireRole({ roleKeys, children }) {
  const { user } = useSession() // Gets the current user's information.

  // Checks whether the user's role is in the allowed role list.
  if (!user || !user.role || !roleKeys.includes(user.role.key)) { // Blocks the user if their account or role is missing or not allowed.
    return <ForbiddenPage /> // Shows the access denied page.
  }
  return children       // Shows the page if the user's role is allowed.
}

// Sends the user to their correct home page.
export function HomeRedirect() {
  const { user } = useSession() // Gets the current user's information.
  return <Navigate to={homePathFor(user)} replace /> // Opens the home page based on the user's role.
}
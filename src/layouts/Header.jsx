// Main purpose: Renders the top header with navigation, notifications, theme toggle, and user menu.

import { ChevronDownIcon, IdCardIcon, Loader2Icon, LogOutIcon, MenuIcon } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { BrandMark } from '@/components/BrandMark'
import { ThemeToggle } from '@/components/ThemeToggle'
import { UserAvatar } from '@/components/UserAvatar'
import { Button } from '@/components/ui/button'
import { Dialog, SheetContent } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { findCurrentItem } from '@/config/navigation'
import { useLogoutMutation } from '@/features/auth/authApi'
import { useSession } from '@/features/auth/useSession'
import { NotificationBell } from '@/features/notifications/NotificationBell'
import { normalizeError } from '@/lib/apiError'
import { fullName } from '@/lib/format'
import { SidebarAccount, SidebarNav } from './Sidebar'

// Shows the signed-in user's profile shortcut and logout action.
function UserMenu() {
  const { user, can } = useSession()
  const navigate = useNavigate()
  const [logout, { isLoading }] = useLogoutMutation()

  // The session is cleared only after the backend confirms the logout.
  async function handleLogout(event) {
    event.preventDefault()
    try {
      await logout().unwrap()
    } catch (error) {
      toast.error('Could not log out', { description: normalizeError(error).message })
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-10 gap-2.5 px-2" aria-label={'Account menu for ' + fullName(user)}>
          <UserAvatar person={user} photoPath="/profile/photo" photoVersion={user.photoUpdatedAt} />
          <ChevronDownIcon className="hidden text-muted-foreground sm:block" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60">
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate text-sm font-medium text-foreground">{fullName(user)}</span>
          <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {can('profile:view') ? (
          <DropdownMenuItem onSelect={() => navigate('/profile')}>
            <IdCardIcon aria-hidden="true" />
            My Personnel Information
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onSelect={handleLogout} disabled={isLoading}>
          {isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : <LogOutIcon aria-hidden="true" />}
          {isLoading ? 'Logging out…' : 'Log out'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Where the user is, e.g. "Company / Employees" (wide screens only).
function CurrentPlace() {
  const { user } = useSession()
  const { pathname } = useLocation()
  const current = findCurrentItem(user, pathname)
  if (!current) {
    return null
  }
  return (
    <p className="hidden items-center gap-2 text-sm leading-none lg:flex">
      <span className="text-muted-foreground">{current.sectionTitle}</span>
      <span className="text-muted-foreground/55" aria-hidden="true">
        /
      </span>
      <span className="font-semibold text-foreground">{current.item.label}</span>
    </p>
  )
}

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-20 flex h-15 items-center gap-3 border-b border-border/75 bg-background/80 px-4 backdrop-blur-xl dark:border-border sm:px-6 lg:px-8">
      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open navigation menu">
          <MenuIcon aria-hidden="true" />
        </Button>
        <SheetContent title="Navigation" className="sidebar-surface">
          <div className="flex h-15 shrink-0 items-center border-b border-sidebar-border px-5">
            <BrandMark inverted showDescription />
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-5">
            <SidebarNav onNavigate={() => setMenuOpen(false)} />
          </div>
          <div className="border-t border-sidebar-border p-3">
            <SidebarAccount onNavigate={() => setMenuOpen(false)} />
          </div>
        </SheetContent>
      </Dialog>

      <div className="lg:hidden">
        <BrandMark />
      </div>

      <CurrentPlace />

      <div className="ml-auto flex items-center gap-1">
        <NotificationBell />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  )
}

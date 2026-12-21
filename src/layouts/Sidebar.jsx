import { ChevronRightIcon } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { BrandMark } from '@/components/BrandMark'
import { UserAvatar } from '@/components/UserAvatar'
import { isItemActive, visibleNavigation } from '@/config/navigation'
import { useSession } from '@/features/auth/useSession'
import { fullName } from '@/lib/format'
import { cn } from '@/lib/utils'

// One menu item. It opens its first page and stays highlighted on all its pages.
// Active: a glacier-tinted panel with a warm amber rail on the dark navigation.
function SidebarLink({ item, isActive, onNavigate }) {
  return (
    <Link
      to={item.pages[0].to}
      onClick={onNavigate}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'group flex h-10 items-center gap-3 rounded-lg px-3 text-sm transition-[color,background-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-sidebar-foreground/60 focus-visible:outline-none',
        isActive
          ? 'bg-sidebar-active font-semibold text-sidebar-active-foreground shadow-[inset_3px_0_0_var(--nav-marker)]'
          : 'font-medium text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground',
      )}
    >
      <item.icon className={cn('size-4 shrink-0 transition-colors', isActive ? 'text-highlight' : 'text-sidebar-muted/90 group-hover:text-sidebar-foreground')} aria-hidden="true" />
      <span className="truncate">{item.label}</span>
    </Link>
  )
}

// Navigation built from the user's backend permissions (src/config/navigation.js).
export function SidebarNav({ onNavigate }) {
  const { user } = useSession()
  const { pathname } = useLocation()
  return (
    <nav aria-label="Main" className="flex flex-col gap-6">
      {visibleNavigation(user).map((section) => (
        <div key={section.title}>
          <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.16em] text-sidebar-muted/80 uppercase">{section.title}</p>
          <ul className="flex flex-col gap-1">
            {section.items.map((item) => (
              <li key={item.label}>
                <SidebarLink item={item} isActive={isItemActive(item, pathname)} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

// The person's name and role; it opens My Personnel Information.
export function SidebarAccount({ onNavigate }) {
  const { user, can } = useSession()
  const content = (
    <>
      <UserAvatar person={user} photoPath="/profile/photo" photoVersion={user.photoUpdatedAt} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold text-sidebar-foreground">{fullName(user)}</span>
        <span className="block truncate text-xs text-sidebar-muted">{user.role ? user.role.name : ''}</span>
      </span>
    </>
  )

  if (!can('profile:view')) {
    return <div className="flex items-center gap-3 px-3 py-2">{content}</div>
  }
  return (
    <Link
      to="/profile"
      onClick={onNavigate}
      title="My Personnel Information"
      className="flex items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-sidebar-hover focus-visible:ring-2 focus-visible:ring-sidebar-foreground/60 focus-visible:outline-none"
    >
      {content}
      <ChevronRightIcon className="size-4 shrink-0 text-sidebar-muted" aria-hidden="true" />
    </Link>
  )
}

export function Sidebar() {
  return (
    <aside className="sidebar-surface fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border text-sidebar-foreground lg:flex">
      <div className="flex h-15 shrink-0 items-center border-b border-sidebar-border px-5">
        <BrandMark inverted showDescription />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-5">
        <SidebarNav />
      </div>
      <div className="border-t border-sidebar-border p-3">
        <SidebarAccount />
      </div>
    </aside>
  )
}

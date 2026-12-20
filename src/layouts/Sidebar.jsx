import { ChevronRightIcon } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { BrandMark } from '@/components/BrandMark'
import { UserAvatar } from '@/components/UserAvatar'
import { isItemActive, visibleNavigation } from '@/config/navigation'
import { useSession } from '@/features/auth/useSession'
import { fullName } from '@/lib/format'
import { cn } from '@/lib/utils'

// One menu item. It opens its first page and stays highlighted on all its pages.
// Active: a soft petrol tint with a thin petrol edge on the left (the same in light and dark mode).
// Others: plain text, with a soft grey background on hover.
function SidebarLink({ item, isActive, onNavigate }) {
  return (
    <Link
      to={item.pages[0].to}
      onClick={onNavigate}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'flex h-9 items-center gap-3 rounded-md px-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        isActive
          ? 'bg-accent-soft font-medium text-accent-soft-foreground shadow-[inset_2px_0_0_var(--accent)]'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      <item.icon className="size-4 shrink-0" aria-hidden="true" />
      <span className="truncate">{item.label}</span>
    </Link>
  )
}

// Navigation built from the user's backend permissions (src/config/navigation.js).
export function SidebarNav({ onNavigate }) {
  const { user } = useSession()
  const { pathname } = useLocation()
  return (
    <nav aria-label="Main" className="flex flex-col gap-5">
      {visibleNavigation(user).map((section) => (
        <div key={section.title}>
          <p className="mb-1.5 px-3 text-xs font-medium text-muted-foreground">{section.title}</p>
          <ul className="flex flex-col gap-0.5">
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
        <span className="block truncate text-[13px] font-medium">{fullName(user)}</span>
        <span className="block truncate text-xs text-muted-foreground">{user.role ? user.role.name : ''}</span>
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
      className="flex items-center gap-3 rounded-md px-3 py-2 transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {content}
      <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  )
}

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-sidebar lg:flex">
      <div className="flex h-15 shrink-0 items-center border-b px-5">
        <BrandMark showDescription />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <SidebarNav />
      </div>
      <div className="border-t p-2">
        <SidebarAccount />
      </div>
    </aside>
  )
}

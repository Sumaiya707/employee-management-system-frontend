// Main purpose: Builds the permission-based sidebar navigation and account link.

import { ChevronDownIcon, ChevronRightIcon } from 'lucide-react'
import { useId, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { BrandMark } from '@/components/BrandMark'
import { UserAvatar } from '@/components/UserAvatar'
import { findActivePage, isItemActive, visibleNavigation } from '@/config/navigation'
import { useSession } from '@/features/auth/useSession'
import { useOwnEmployee } from '@/features/profile/useOwnEmployee'
import { fullName } from '@/lib/format'
import { cn } from '@/lib/utils'

// Shared class names for sidebar links and icons.
const itemBase =
  'group flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm transition-[color,background-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-sidebar-foreground/60 focus-visible:outline-none'

const iconBase = 'size-4 shrink-0 transition-colors'

// One menu item with a single page. It opens that page and stays highlighted on
// its detail pages too.
function SidebarLink({ item, isActive, onNavigate }) {
  return (
    <Link
      to={item.pages[0].to}
      onClick={onNavigate}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        itemBase,
        isActive
          ? 'bg-sidebar-active font-semibold text-sidebar-active-foreground shadow-[inset_3px_0_0_var(--nav-marker)]'
          : 'font-medium text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground',
      )}
    >
      <item.icon className={cn(iconBase, isActive ? 'text-highlight' : 'text-sidebar-muted/90 group-hover:text-sidebar-foreground')} aria-hidden="true" />
      <span className="truncate">{item.label}</span>
    </Link>
  )
}

// One menu item with a dropdown of its pages (views / sub-pages). The dropdown
// opens for the current feature and can be toggled by clicking the item. The
// parent keys it by the active page, so navigating into the feature opens it.
function SidebarGroup({ item, activePage, onNavigate }) {
  const isActive = activePage !== null
  const [open, setOpen] = useState(isActive)
  const listId = useId()

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(!open)}
        className={cn(
          itemBase,
          isActive
            ? 'bg-sidebar-hover font-semibold text-sidebar-foreground'
            : 'font-medium text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground',
        )}
      >
        <item.icon className={cn(iconBase, isActive ? 'text-highlight' : 'text-sidebar-muted/90 group-hover:text-sidebar-foreground')} aria-hidden="true" />
        <span className="truncate">{item.label}</span>
        <ChevronDownIcon className={cn('ml-auto size-4 shrink-0 text-sidebar-muted transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>
      {open ? (
        <ul id={listId} className="mt-1 mb-1 ml-6 flex flex-col gap-0.5 border-l border-sidebar-border/70 pl-2">
          {item.pages.map((page) => {
            const pageIsActive = page === activePage
            return (
              <li key={page.to}>
                <Link
                  to={page.to}
                  onClick={onNavigate}
                  aria-current={pageIsActive ? 'page' : undefined}
                  className={cn(
                    'flex h-8 items-center rounded-lg px-3 text-[13px] transition-[color,background-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-sidebar-foreground/60 focus-visible:outline-none',
                    pageIsActive
                      ? 'bg-sidebar-active font-semibold text-sidebar-active-foreground shadow-[inset_3px_0_0_var(--nav-marker)]'
                      : 'font-medium text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground',
                  )}
                >
                  <span className="truncate">{page.label || item.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}

// Navigation built from the user's backend permissions (src/config/navigation.js).
export function SidebarNav({ onNavigate }) {
  const { user } = useSession()
  const { pathname, search } = useLocation()
  const own = useOwnEmployee()
  // undefined while the profile is loading, so employee-only views do not flash.
  const hasEmployee = own.known ? Boolean(own.employee) : undefined
  const searchParams = new URLSearchParams(search)

  return (
    <nav aria-label="Main" className="flex flex-col gap-6">
      {visibleNavigation(user, hasEmployee).map((section) => (
        <div key={section.title}>
          <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.16em] text-sidebar-muted/80 uppercase">{section.title}</p>
          <ul className="flex flex-col gap-1">
            {section.items.map((item) => {
              const activePage = findActivePage(item, pathname, searchParams)
              return (
                <li key={item.label + ':' + item.pages[0].to}>
                  {item.pages.length > 1 ? (
                    <SidebarGroup
                      key={activePage ? activePage.to : 'closed'}
                      item={item}
                      activePage={activePage}
                      onNavigate={onNavigate}
                    />
                  ) : (
                    <SidebarLink item={item} isActive={isItemActive(item, pathname)} onNavigate={onNavigate} />
                  )}
                </li>
              )
            })}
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

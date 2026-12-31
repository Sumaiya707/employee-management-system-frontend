
 // Main purpose: Sidebar-এর menu, dropdown এবং নিচের user account দেখায়।
 // এখানে menu-এর design, active page, permission অনুযায়ী visibility
 // এবং profile link control করা হয়। Menu-এর data আসে config/navigation.js থেকে।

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

// Sidebar-এর সব menu item-এর common styling।
const itemBase =
  'group flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm transition-[color,background-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-sidebar-foreground/60 focus-visible:outline-none'

const iconBase = 'size-4 shrink-0 transition-colors'

// Single-page menu: click করলে সরাসরি ওই page-এ যায়।
// Current page বা তার detail page হলে menu active দেখায়।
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

// Dropdown menu: একটি menu-এর ভিতরে একাধিক page থাকলে এটি ব্যবহার হয়।
// Current feature active হলে dropdown automatically open হয়;
// user চাইলে click করে open/close করতে পারে।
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
            // যে sub-page বর্তমানে খোলা আছে, সেটিকে active দেখায়।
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

// Main navigation function: user-এর role ও permissions অনুযায়ী menu তৈরি করে।
// URL দেখে কোন page active সেটিও নির্ধারণ করে।
export function SidebarNav({ onNavigate }) {
  const { user } = useSession()
  const { pathname, search } = useLocation()
  const own = useOwnEmployee()

  // Employee profile loading শেষ না হওয়া পর্যন্ত employee-only menu hide রাখে।
  const hasEmployee = own.known ? Boolean(own.employee) : undefined
  const searchParams = new URLSearchParams(search)

  return (
    <nav aria-label="Main" className="flex flex-col gap-6">
      {/* Config থেকে শুধু user-এর জন্য visible menu sections দেখায়। */}
      {visibleNavigation(user, hasEmployee).map((section) => (
        <div key={section.title}>
          <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.16em] text-sidebar-muted/80 uppercase">{section.title}</p>
          <ul className="flex flex-col gap-1">
            {section.items.map((item) => {
              // Current URL ও query দেখে menu-এর active page খুঁজে বের করে।
              const activePage = findActivePage(item, pathname, searchParams)

              return (
                <li key={item.label + ':' + item.pages[0].to}>
                  {/* এক page হলে SidebarLink, একাধিক page হলে SidebarGroup। */}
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

// Bottom account section: logged-in user's photo, name ও role দেখায়।
// profile:view permission থাকলে click করে My Personnel Information খোলা যায়।
export function SidebarAccount({ onNavigate }) {
  const { user, can } = useSession()

  // Account-এর basic information একসঙ্গে দেখানোর জন্য content।
  const content = (
    <>
      <UserAvatar person={user} photoPath="/profile/photo" photoVersion={user.photoUpdatedAt} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold text-sidebar-foreground">{fullName(user)}</span>
        <span className="block truncate text-xs text-sidebar-muted">{user.role ? user.role.name : ''}</span>
      </span>
    </>
  )

  // Profile permission না থাকলে শুধু user information দেখায়, link দেয় না।
  if (!can('profile:view')) {
    return <div className="flex items-center gap-3 px-3 py-2">{content}</div>
  }

  // Permission থাকলে account section click করে profile page খোলা যায়।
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

// Main Sidebar layout: উপরে BrandMark, মাঝখানে navigation,
// এবং নিচে logged-in user's account section দেখায়।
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

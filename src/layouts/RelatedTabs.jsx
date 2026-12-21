import { NavLink, useLocation } from 'react-router'
import { findCurrentItem } from '@/config/navigation'
import { useSession } from '@/features/auth/useSession'
import { cn } from '@/lib/utils'

// Tabs between pages that belong together, e.g. My Calendar: My Schedule | Holidays.
// They come from the same list as the sidebar (src/config/navigation.js).
// Not shown on detail pages (e.g. one task): those have their own back link.
export function RelatedTabs() {
  const { user } = useSession()
  const { pathname } = useLocation()
  const current = findCurrentItem(user, pathname)

  if (!current || current.item.pages.length < 2) {
    return null
  }
  const isListPage = current.item.pages.some((page) => page.to === pathname)
  if (!isListPage) {
    return null
  }

  return (
    <nav aria-label={current.item.label} className="mb-6 flex flex-wrap gap-x-7 border-b border-border/80">
      {current.item.pages.map((page) => (
        <NavLink
          key={page.to}
          to={page.to}
          className={({ isActive }) =>
            cn(
              '-mb-px border-b-2 pb-2.5 text-sm font-semibold tracking-[-0.005em] transition-colors focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              isActive ? 'border-highlight text-foreground' : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
            )
          }
        >
          {page.label}
        </NavLink>
      ))}
    </nav>
  )
}

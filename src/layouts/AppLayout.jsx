import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router'
import { LoadingBlock } from '@/components/QueryState'
import { LunchBreakModal } from '@/features/lunch/LunchBreakModal'
import { cn } from '@/lib/utils'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

// The signed-in application: sidebar (desktop) or drawer (mobile), header, page.
export function AppLayout() {
  const { pathname } = useLocation()
  // The AI Assistant fills the whole page; every other page has margins and a maximum width.
  const isChat = pathname === '/assistant' || pathname.startsWith('/assistant/')
  // Only the dashboard content column gets the dashboard palette. The sidebar sits
  // outside this column, so its colours and states stay exactly the same.
  const isDashboard = pathname === '/dashboard' || pathname.startsWith('/dashboard/')

  return (
    <div className="app-shell min-h-svh">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className={cn('flex min-h-svh flex-col lg:pl-64', isDashboard && 'dashboard-theme')}>
        <Header />
        <main
          id="main-content"
          tabIndex={-1}
          className={cn('w-full flex-1 outline-none', isChat ? '' : 'mx-auto max-w-[1400px] px-4 pt-4 pb-6 sm:px-6 lg:px-8 lg:pt-5 lg:pb-8')}
        >
          <Suspense fallback={<LoadingBlock />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      {/* The running lunch break, in the middle of the screen on every page. */}
      <LunchBreakModal />
    </div>
  )
}

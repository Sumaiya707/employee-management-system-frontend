// Main purpose: Show a header bell with the user's notifications and quick links to them.
// The bell button in the header with the user's notifications.
// Users are told about changes that concern them; clicking opens the related page.
import { BellIcon } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { timeAgo } from '@/lib/relativeTime'
import { cn } from '@/lib/utils'
import { useListNotificationsQuery, useMarkAllNotificationsReadMutation, useMarkNotificationReadMutation } from './notificationsApi'

// Check for new notifications every 60 seconds
const REFRESH_EVERY_MS = 60000

// Pages a notification may open. Stored notifications can be older than the
// app: links to removed pages are never followed, so nothing lands on a dead route.
const NOTIFICATION_PAGES = [
  '/dashboard',
  '/profile',
  '/employees',
  '/attendance',
  '/my-attendance',
  '/leave',
  '/my-leave',
  '/holidays',
  '/shifts',
  '/tasks',
  '/my-tasks',
  '/schedule',
  '/departments',
  '/designations',
  '/leave-types',
  '/work-calendar',
  '/roles',
  '/activity',
  '/assistant',
]

// Keep links inside the app's known pages and fall back to the dashboard.
function safeNotificationPath(link) {
  if (!link || typeof link !== 'string' || !link.startsWith('/') || link.startsWith('//')) {
    return '/dashboard'
  }
  const path = link.split(/[?#]/, 1)[0]
  const known = NOTIFICATION_PAGES.some((page) => path === page || path.startsWith(page + '/'))
  return known ? link : '/dashboard'
}

export function NotificationBell() {
  const navigate = useNavigate()
  // Display notifications received by the logged-in user
  const notifications = useListNotificationsQuery({ limit: 10 }, { pollingInterval: REFRESH_EVERY_MS })
  // Actions for marking one notification or all notifications as read.
  const [markRead] = useMarkNotificationReadMutation()
  const [markAllRead] = useMarkAllNotificationsReadMutation()

  // Read the notification list and unread count when data arrives.
  let items = []
  let unreadCount = 0
  if (notifications.data) {
    items = notifications.data.items
    unreadCount = notifications.data.meta.unreadCount || 0
  }

  // Mark the notification read, then open its page
  function openNotification(notification) {
    if (!notification.isRead) {
      markRead(notification.id)
    }
    if (notification.link) {
      navigate(safeNotificationPath(notification.link))
    }
  }

  // The number shown on the bell: "9+" for ten or more
  let countText = String(unreadCount)
  if (unreadCount > 9) {
    countText = '9+'
  }

  let bellLabel = 'Notifications'
  if (unreadCount > 0) {
    bellLabel = 'Notifications, ' + unreadCount + ' unread'
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={bellLabel}>
          <BellIcon aria-hidden="true" />
          {unreadCount > 0 ? (
            <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] leading-4 font-semibold text-white dark:text-background">
              {countText}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-foreground">Notifications</span>
          {unreadCount > 0 ? (
            <button type="button" className="text-xs font-normal text-accent hover:underline" onClick={() => markAllRead()}>
              Mark all as read
            </button>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {items.length === 0 ? <p className="px-2 py-6 text-center text-sm text-muted-foreground">You have no notifications.</p> : null}

        {/* List each notification with its unread dot, text and time. */}
        {items.map((notification) => (
          <DropdownMenuItem key={notification.id} onSelect={() => openNotification(notification)} className="items-start">
            {/* A small dot marks notifications not read yet */}
            <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', notification.isRead ? 'bg-transparent' : 'bg-accent')} aria-hidden="true" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className={cn('text-sm', notification.isRead ? 'text-muted-foreground' : 'font-medium text-foreground')}>{notification.title}</span>
              <span className="text-xs whitespace-normal text-muted-foreground">{notification.text}</span>
              <span className="text-[11px] text-muted-foreground">{timeAgo(notification.createdAt)}</span>
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

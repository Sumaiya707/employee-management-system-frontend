// Main purpose: Show toast notifications styled for the current light or dark theme.
import { Toaster } from 'sonner'
import { useTheme } from '@/app/themeContext'

// Sonner toasts, matched to the light/dark theme and the app's colours.
export function AppToaster() {
  // Read the active theme so the toaster colours match the page.
  const { resolved } = useTheme()
  return (
    <Toaster
      theme={resolved}
      position="top-right"
      closeButton
      toastOptions={{
        classNames: {
          toast: '!rounded-xl !border !border-border !bg-popover !text-popover-foreground !font-sans !shadow-[var(--shadow-raised)]',
          description: '!text-muted-foreground',
          error: '[&_[data-icon]]:!text-danger',
          success: '[&_[data-icon]]:!text-success',
        },
      }}
    />
  )
}

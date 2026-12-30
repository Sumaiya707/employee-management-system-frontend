// Main purpose: Show the app brand mark with its monogram, name, and optional description.
import { useTheme } from '@/app/themeContext'
import { BRAND } from '@/config/brand'
import { cn } from '@/lib/utils'

// Text-based brand: a warm monogram and deep teal wordmark.
export function BrandMark({ className, inverted = false, showDescription = false }) {
  const { resolved } = useTheme()
  // Dark backgrounds (inverted or dark theme) use the light/cream logo;
  // light backgrounds use the dark/teal logo.
  const isDarkBg = inverted || resolved === 'dark'
  const logoSrc = isDarkBg ? '/peopledesk-logo-light.png' : '/peopledesk-logo-dark.png'

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <img
        src={logoSrc}
        alt=""
        aria-hidden="true"
        className="size-8.5 shrink-0 object-contain"
      />
      <span className="flex flex-col leading-tight">
        <span className={cn('font-display text-[18px] leading-none font-semibold tracking-[-0.035em]', inverted ? 'text-sidebar-foreground' : 'text-foreground')}>
          {BRAND.name}
        </span>
        {showDescription ? (
          <span className={cn('mt-1 text-[10px] tracking-[0.04em]', inverted ? 'text-sidebar-muted' : 'text-muted-foreground')}>{BRAND.description}</span>
        ) : null}
      </span>
    </div>
  )
}

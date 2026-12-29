// Light / dark theme preference is kept in localStorage.
// Nothing about the login session is stored there.
// index.html applies the same theme before React starts to avoid a flash.

export const THEME_STORAGE_KEY = 'peopledesk-theme'
export const THEME_CHOICES = ['light', 'dark']

export function readThemeChoice() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (THEME_CHOICES.includes(saved)) {
      return saved
    }
  } catch {
        // Storage can be blocked; fall back to light theme.
  }
  return 'light'
}

export function saveThemeChoice(choice) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, choice)
  } catch {
    // Not saved; the choice still applies until the page is reloaded.
  }
}

export function applyTheme(resolved) {
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.style.colorScheme = resolved
}

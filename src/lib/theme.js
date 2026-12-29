// Light / dark theme preference is stored in the browser.
export const THEME_STORAGE_KEY = 'peopledesk-theme'    // Name used to save the theme in localStorage.
export const THEME_CHOICES = ['light', 'dark']         // Available theme options.

export function readThemeChoice() { // Reads the previously saved theme.
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY) // Gets the saved theme from the browser.

    if (THEME_CHOICES.includes(saved)) {                     // Checks if the saved theme is valid.
      return saved                                          // Returns light or dark.
    }
  } catch {
                                                           // Storage can be blocked; use light theme instead.
  }

  return 'light'                                          // Default theme when nothing valid is saved.
}

export function saveThemeChoice(choice) {                  // Saves the user's selected theme.
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, choice) // Stores the selected theme in the browser.
  } catch {
                                                           // Theme still works temporarily if saving fails.
  }
}

export function applyTheme(resolved) { // Applies the selected theme to the website.
  const root = document.documentElement // Gets the main HTML root element.

  root.classList.toggle('dark', resolved === 'dark')      // Adds dark class for dark mode; removes it for light mode.
  root.style.colorScheme = resolved                       // Sets the browser's active color scheme.
}

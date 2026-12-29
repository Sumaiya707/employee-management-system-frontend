//THIS manages and applies Light Mode / Dark Mode across the entire website.

import { useEffect, useMemo, useState } from 'react'
import { applyTheme, readThemeChoice, saveThemeChoice } from '@/lib/theme'
import { ThemeContext } from './themeContext'

export function ThemeProvider({ children }) {          // Provides theme settings to all child components.
  const [choice, setChoiceState] = useState(readThemeChoice)   // Reads the user's previously saved theme preference.

  const resolved = choice
  useEffect(() => {
    applyTheme(resolved)
  }, [resolved])

  const value = useMemo(
    () => ({
      choice: choice,
      resolved: resolved,
      setChoice: (next) => {
        saveThemeChoice(next)
        setChoiceState(next)
      },
    }),
    [choice, resolved],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

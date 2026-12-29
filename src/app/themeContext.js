// to pass theme information to other React components.
import { createContext, useContext } from 'react'

//Tracks the option selected by the user: 'light', 'dark'
// resolved — Represents the actual theme currently active on the screen.
export const ThemeContext = createContext({ choice: 'system', resolved: 'light', setChoice: () => {} })

// { choice: "light" | "dark" | "system", resolved: "light" | "dark", setChoice }
export function useTheme() {
  return useContext(ThemeContext)
}

// to pass theme information to other React components.
import { createContext, useContext } from 'react'

//Tracks the option selected by the user: 'light', 'dark'
// resolved — Represents the actual theme currently active on the screen.
// setChoice — Function used to update or change the current theme.
export const ThemeContext = createContext({ choice: 'light', resolved: 'light', setChoice: () => {} })

// { choice: "light" | "dark" | "system", resolved: "light" | "dark", setChoice }
export function useTheme() {
  return useContext(ThemeContext)
}

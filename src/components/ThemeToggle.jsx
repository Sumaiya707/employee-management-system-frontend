// Main purpose: Let the user switch between light and dark colour themes.
import { MoonIcon, SunIcon } from 'lucide-react'
import { useTheme } from '@/app/themeContext'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

export function ThemeToggle({ variant = 'ghost' }) {  //এখানে ThemeToggle হলো button ও dropdown তৈরি করা component
  // Read the saved choice and the active theme from the theme context.
  const { choice, resolved, setChoice } = useTheme()
  // Show the icon for the active theme and a menu to change it.
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={variant} size="icon" aria-label={'Colour theme: ' + choice}>
          {resolved === 'dark' ? <MoonIcon aria-hidden="true" /> : <SunIcon aria-hidden="true" />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-40">
        <DropdownMenuLabel>Appearance</DropdownMenuLabel>
      
        {/*Selecting Light or Dark calls setChoice to update the saved theme. */}
        {/*এখানে Light অথবা Dark নির্বাচন করলে setChoice function কাজ করে */}

        <DropdownMenuRadioGroup value={choice} onValueChange={setChoice}>  
          <DropdownMenuRadioItem value="light">
            <SunIcon aria-hidden="true" />
            Light
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <MoonIcon aria-hidden="true" />
            Dark
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

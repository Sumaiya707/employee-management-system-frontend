// The seconds of lunch used so far, counted on every second.
// The server sends usedSeconds (counted on the SERVER at the moment of loading),
// so a wrong clock on the employee's computer does not matter. The page only adds
// the seconds that passed since that answer arrived (loadedAt).
import { useEffect, useState } from 'react'

export function useLunchSeconds(usedSeconds, loadedAt) {
  // The time now, updated every second.
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const secondsSinceLoaded = Math.max(0, Math.floor((now - loadedAt) / 1000))
  return usedSeconds + secondsSinceLoaded
}

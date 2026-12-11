import { useCallback, useEffect, useState } from 'react'
import type { Theme } from './types'

const THEME_KEY = 'lighthouse.theme'

function storedTheme(): Theme {
  return window.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
}

export function useTheme(): { theme: Theme; setTheme: (theme: Theme) => void } {
  const [theme, setThemeState] = useState<Theme>(storedTheme)

  useEffect(() => {
    if (theme === 'dark') document.documentElement.dataset.theme = 'dark'
    else delete document.documentElement.dataset.theme
  }, [theme])

  const setTheme = useCallback((next: Theme) => {
    window.localStorage.setItem(THEME_KEY, next)
    setThemeState(next)
  }, [])

  return { theme, setTheme }
}

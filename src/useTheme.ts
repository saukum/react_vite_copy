import { useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

// Тот же ключ читает скрипт в index.html, чтобы тема не мигала при загрузке.
const STORAGE_KEY = 'theme'

function hasSavedTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null
  } catch {
    return false
  }
}

/** Пока пользователь не выбрал тему сам, она повторяет системную. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  )

  // Tailwind и shadcn включают тёмную тему классом dark на <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)')
    const follow = () => {
      if (!hasSavedTheme()) setTheme(system.matches ? 'dark' : 'light')
    }
    system.addEventListener('change', follow)
    return () => system.removeEventListener('change', follow)
  }, [])

  function chooseTheme(next: Theme) {
    setTheme(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Хранилище недоступно: выбор действует до перезагрузки.
    }
  }

  return { theme, chooseTheme }
}

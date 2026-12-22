import { useState } from 'react'

type Theme = 'light' | 'dark'

const PAGE_COLOR: Record<Theme, string> = { light: '#eef2f0', dark: '#0f1615' }

/** Первую тему ставит скрипт в index.html до отрисовки, чтобы страница не мигала. */
function readTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(readTheme)
  const next: Theme = theme === 'dark' ? 'light' : 'dark'

  function toggle() {
    document.documentElement.dataset.theme = next
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', PAGE_COLOR[next])
    try {
      localStorage.setItem('buyer-cabinet-theme', next)
    } catch {
      // Хранилище запрещено в браузере: тема поменяется до перезагрузки.
    }
    setTheme(next)
  }

  return (
    <button type="button" className="button theme-toggle" onClick={toggle}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        {next === 'dark' ? (
          <path d="M16.5 11.8A6.8 6.8 0 0 1 8.2 3.5a6.8 6.8 0 1 0 8.3 8.3Z" />
        ) : (
          <path d="M10 6.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM10 1.8v1.4M10 16.8v1.4M1.8 10h1.4M16.8 10h1.4M4.2 4.2l1 1M14.8 14.8l1 1M4.2 15.8l1-1M14.8 5.2l1-1" />
        )}
      </svg>
      <span>{next === 'dark' ? 'Тёмная тема' : 'Светлая тема'}</span>
    </button>
  )
}

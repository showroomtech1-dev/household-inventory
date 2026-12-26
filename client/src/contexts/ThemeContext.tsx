import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

export type Theme = "system" | "light" | "dark"
const KEY = "hs-theme"
const ThemeContext = createContext<{ theme: Theme; setTheme: (t: Theme) => void } | null>(null)

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === "light" || saved === "dark" ? saved : "system"
  } catch {
    return "system"
  }
}

function apply(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#151012" : "#f8f5f4")
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readTheme)
  useEffect(() => {
    try {
      if (theme === "system") localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, theme)
    } catch {
      // Storage is blocked; the choice lasts for this visit.
    }
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const update = () => apply(theme === "dark" || (theme === "system" && media.matches))
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [theme])
  const value = useMemo(() => ({ theme, setTheme }), [theme])
  return <ThemeContext value={value}>{children}</ThemeContext>
}

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) throw new Error("useTheme needs a ThemeProvider")
  return value
}

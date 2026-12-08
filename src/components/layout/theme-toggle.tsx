"use client"

import { useState, useEffect } from "react"
import { Sun, Moon } from "lucide-react"

const THEME_STORAGE_KEY = "worshipflow_theme_v2"

export function applyThemePreference(theme: "dark" | "light") {
  if (typeof document === "undefined") return
  const root = document.documentElement
  if (theme === "dark") {
    root.classList.add("dark")
  } else {
    root.classList.remove("dark")
  }
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<"dark" | "light">("light")
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as "dark" | "light" | null
    const initial = saved || "light"
    setTheme(initial)
    applyThemePreference(initial)
  }, [])

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark"
    setTheme(next)
    localStorage.setItem(THEME_STORAGE_KEY, next)
    applyThemePreference(next)
  }

  if (!mounted) {
    return (
      <div className={`w-9 h-9 rounded-full border border-border/80 bg-card shadow-2xs ${className}`} />
    )
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className={`flex h-9 w-9 items-center justify-center rounded-full border border-border/80 bg-card text-slate-600 hover:text-[#0F254A] hover:bg-secondary/60 shadow-2xs transition-colors cursor-pointer ${className}`}
    >
      {theme === "dark" ? (
        <Sun className="h-4 w-4" />
      ) : (
        <Moon className="h-4 w-4" />
      )}
    </button>
  )
}

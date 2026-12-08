"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Menu, Search, ChevronRight } from "lucide-react"
import { ThemeToggle } from "./theme-toggle"
import { NotificationBell } from "./notification-bell"
import { useEffect, useRef, useState } from "react"

interface HeaderProps {
  onOpenSidebar?: () => void
}

const LOCAL_PROFILE_KEY = "worshipflow_user_profile_v1"

function getBreadcrumb(pathname: string) {
  if (pathname === "/") return { parent: "Dashboard", current: "Overview" }
  if (pathname.startsWith("/setlists/calendar")) return { parent: "Planning", current: "Schedule Calendar" }
  if (pathname.startsWith("/setlists/builder")) return { parent: "Setlists", current: "Builder" }
  if (pathname.startsWith("/setlists/new")) return { parent: "Setlists", current: "New Setlist" }
  if (pathname.startsWith("/setlists")) return { parent: "Worship Planning", current: "Setlists" }
  if (pathname.startsWith("/songs")) return { parent: "Worship Planning", current: "Song Library" }
  if (pathname.startsWith("/practice/readiness")) return { parent: "Practice", current: "Team Readiness" }
  if (pathname.startsWith("/practice")) return { parent: "Practice", current: "Practice Hub" }
  if (pathname.startsWith("/perform")) return { parent: "Stage", current: "Live Stage Mode" }
  if (pathname.startsWith("/chat")) return { parent: "Planning & AI", current: "AI Director" }
  if (pathname.startsWith("/analytics/leaders")) return { parent: "Analytics", current: "Leader Keys" }
  if (pathname.startsWith("/analytics")) return { parent: "Analytics", current: "Song Frequency" }
  if (pathname.startsWith("/admin/team")) return { parent: "Team", current: "Roster" }
  if (pathname.startsWith("/settings")) return { parent: "System", current: "Settings" }
  if (pathname.startsWith("/profile")) return { parent: "System", current: "Profile" }
  return { parent: "RIFF", current: "Overview" }
}

export function Header({ onOpenSidebar }: HeaderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [userSummary, setUserSummary] = useState({
    name: "Aeron",
    email: "atsusariaeron05@gmail.com",
  })
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const crumb = getBreadcrumb(pathname)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCAL_PROFILE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        setUserSummary({
          name: parsed.name || "Aeron",
          email: parsed.email || "atsusariaeron05@gmail.com",
        })
      }
    } catch {}
  }, [pathname])

  // Keyboard shortcut Ctrl+K / Cmd+K to focus search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/songs`)
      setSearchQuery("")
    }
  }

  const initials = userSummary.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "A"

  return (
    <header className="sticky top-0 z-30 w-full border-b border-border/50 bg-background/95 backdrop-blur-xs">
      <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile Menu + Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          {onOpenSidebar && (
            <button
              type="button"
              onClick={onOpenSidebar}
              aria-label="Open navigation menu"
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-full border border-border/80 bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}

          <div className="flex items-center gap-1.5 text-xs truncate">
            <span className="text-muted-foreground hidden sm:inline">{crumb.parent}</span>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground hidden sm:inline shrink-0" />
            <span className="font-semibold text-foreground truncate">{crumb.current}</span>
          </div>
        </div>

        {/* Right: Pill Search Bar + Circular Utility Icons + Profile Pill */}
        <div className="flex items-center gap-2.5">
          <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="h-9 w-56 lg:w-64 pl-9 pr-14 rounded-full border border-border/80 bg-card text-xs text-foreground placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-1 focus:ring-ring"
            />
            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-500 bg-secondary/80 rounded-full px-2 py-0.5">
              ⌘ K
            </span>
          </form>

          <NotificationBell />
          <ThemeToggle />

          <Link
            href="/profile"
            aria-label="User Profile"
            className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-full hover:bg-card/80 transition-colors"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0F254A] text-white text-xs font-extrabold shrink-0 shadow-2xs">
              {initials}
            </span>
            <div className="hidden sm:flex flex-col leading-tight min-w-0">
              <span className="text-xs font-bold text-foreground truncate">
                {userSummary.name}
              </span>
              <span className="text-[11px] text-muted-foreground truncate max-w-[155px]">
                {userSummary.email}
              </span>
            </div>
          </Link>
        </div>
      </div>
    </header>
  )
}

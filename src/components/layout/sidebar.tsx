"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { signOut } from "@/lib/auth"
import {
  LayoutDashboard,
  CalendarDays,
  Calendar,
  Music,
  CheckCircle2,
  ClipboardCheck,
  BarChart3,
  Mic2,
  Users,
  Radio,
  Settings,
  User,
  X,
  LogOut,
  PanelLeft,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "WORSHIP",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard },
      { label: "Setlists", href: "/setlists", icon: CalendarDays },
      { label: "Song Library", href: "/songs", icon: Music },
      { label: "Practice Hub", href: "/practice", icon: CheckCircle2 },
      { label: "Live Stage Mode", href: "/perform", icon: Radio },
    ],
  },
  {
    title: "PLANNING & PREP",
    items: [
      { label: "Schedule Calendar", href: "/setlists/calendar", icon: Calendar },
      { label: "Team Readiness", href: "/practice/readiness", icon: ClipboardCheck },
    ],
  },
  {
    title: "INSIGHTS & TEAM",
    items: [
      { label: "Song Analytics", href: "/analytics/songs", icon: BarChart3 },
      { label: "Leader Keys", href: "/analytics/leaders", icon: Mic2 },
      { label: "Team Roster", href: "/admin/team", icon: Users },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      { label: "System Settings", href: "/settings", icon: Settings },
      { label: "Profile", href: "/profile", icon: User },
    ],
  },
]

export interface SidebarProps {
  isOpenMobile?: boolean
  onCloseMobile?: () => void
}

const SIDEBAR_COLLAPSED_KEY = "riff_sidebar_collapsed_v1"

export function Sidebar({ isOpenMobile = false, onCloseMobile }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [isCollapsed, setIsCollapsed] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY)
      if (saved === "true") setIsCollapsed(true)
    } catch {}
  }, [])

  const toggleCollapsed = () => {
    setIsCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next))
      } catch {}
      return next
    })
  }

  const handleLogOut = async () => {
    onCloseMobile?.()
    try {
      await signOut()
    } catch {
      // ignore if not signed into Supabase Auth yet
    }
    router.push("/login")
    router.refresh()
  }

  const isRouteActive = (href: string) => {
    if (href === "/") return pathname === "/"
    if (href === "/setlists") {
      return (
        pathname === "/setlists" ||
        (pathname.startsWith("/setlists/") && !pathname.startsWith("/setlists/calendar"))
      )
    }
    if (href === "/practice") {
      return pathname === "/practice"
    }
    return pathname === href || pathname.startsWith(href + "/")
  }

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-[#F6F7F9] dark:bg-card text-foreground border-r border-border/70">
      {/* Top Brand Lockup (Aligned h-14 Header + Geometric Display RIFF Wordmark + Sidebar Toggle) */}
      <div
        className={cn(
          "h-14 shrink-0 flex items-center justify-between gap-2",
          collapsed ? "px-2.5" : "px-4"
        )}
      >
        <Link
          href="/"
          onClick={onCloseMobile}
          title="RIFF Home"
          className="inline-flex items-center gap-2.5 group min-w-0"
        >
          <img
            src="/images/riff-icon-dark.png"
            alt="RIFF Logo"
            className="h-7 w-7 object-contain shrink-0 transition-transform duration-200 group-hover:scale-105"
          />
          {!collapsed && (
            <span className="font-brand text-[17px] font-extrabold tracking-[0.06em] text-[#0F254A] dark:text-white leading-none">
              RIFF
            </span>
          )}
        </Link>

        {/* Desktop Sidebar Collapse / Expand Toggle */}
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-[#0F254A] dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/10 transition shrink-0 cursor-pointer"
        >
          <PanelLeft className="w-[17px] h-[17px]" strokeWidth={1.7} />
        </button>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* Categorized Navigation (Quiet Uppercase Section Headers + Generous Group Separation) */}
      <nav
        aria-label="Main Sidebar Navigation"
        className={cn(
          "flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-4",
          collapsed ? "px-2.5 space-y-5" : "px-3 space-y-5"
        )}
      >
        {NAV_GROUPS.map((group, groupIdx) => (
          <div key={group.title}>
            {!collapsed ? (
              <div className="px-3.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                {group.title}
              </div>
            ) : (
              groupIdx > 0 && (
                <div
                  aria-hidden="true"
                  className="border-t border-slate-200/80 dark:border-border/70 mx-1.5 mb-3"
                />
              )
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const active = isRouteActive(item.href)

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex items-center rounded-xl text-[13.5px] tracking-[-0.01em] transition-all duration-150",
                      collapsed ? "justify-center px-2 py-2.5" : "gap-3.5 px-3.5 py-2.5",
                      active
                        ? "bg-white dark:bg-white/10 text-[#0F254A] dark:text-white font-semibold shadow-[0_1px_3px_rgba(15,37,74,0.06)] ring-1 ring-slate-200/70 dark:ring-white/10"
                        : "text-slate-500 dark:text-slate-400 hover:text-[#0F254A] dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/5 font-normal"
                    )}
                  >
                    <Icon
                      strokeWidth={active ? 2 : 1.65}
                      className={cn(
                        "w-[18px] h-[18px] shrink-0 transition-colors",
                        active
                          ? "text-[#0F254A] dark:text-white"
                          : "text-slate-400 group-hover:text-[#0F254A] dark:group-hover:text-white"
                      )}
                    />
                    {!collapsed && (
                      <span className="truncate leading-normal">{item.label}</span>
                    )}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Log Out Button */}
      <div
        className={cn(
          "shrink-0",
          collapsed ? "px-2.5 pb-3" : "px-3 pb-3.5"
        )}
      >
        <div
          aria-hidden="true"
          className={cn(
            "border-t border-slate-200/80 dark:border-border/70 mb-2.5",
            collapsed ? "mx-1.5" : "mx-3"
          )}
        />
        <button
          type="button"
          onClick={handleLogOut}
          title={collapsed ? "Log Out" : undefined}
          className={cn(
            "w-full flex items-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-red-600 hover:bg-red-50/80 dark:hover:bg-red-500/10 transition-colors text-[13.5px] font-normal cursor-pointer",
            collapsed ? "justify-center px-2 py-2.5" : "gap-3.5 px-3.5 py-2.5"
          )}
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" strokeWidth={1.65} />
          {!collapsed && <span className="leading-normal">Log Out</span>}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 sticky top-0 h-screen z-30 transition-[width] duration-200 ease-out",
          collapsedWidthClass(isCollapsed)
        )}
      >
        {renderSidebarContent(isCollapsed)}
      </aside>

      {/* Mobile / Tablet Drawer Overlay (Always Expanded) */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#071327]/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[82vw] h-full shadow-2xl z-10">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}
    </>
  )
}

function collapsedWidthClass(collapsed: boolean) {
  return collapsed ? "w-[82px]" : "w-60"
}

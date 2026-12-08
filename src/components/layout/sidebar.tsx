"use client"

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
  Sparkles,
  BarChart3,
  Mic2,
  Users,
  Radio,
  Settings,
  User,
  X,
  LogOut,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Main Menu",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard },
      { label: "Setlists", href: "/setlists", icon: CalendarDays },
      { label: "Song Library", href: "/songs", icon: Music },
      { label: "Practice Hub", href: "/practice", icon: CheckCircle2 },
      { label: "Live Stage Mode", href: "/perform", icon: Radio },
    ],
  },
  {
    title: "Planning & AI",
    items: [
      { label: "Schedule Calendar", href: "/setlists/calendar", icon: Calendar },
      { label: "Team Readiness", href: "/practice/readiness", icon: ClipboardCheck },
      { label: "AI Director", href: "/chat", icon: Sparkles },
    ],
  },
  {
    title: "Analytics & Team",
    items: [
      { label: "Song Analytics", href: "/analytics/songs", icon: BarChart3 },
      { label: "Leader Keys", href: "/analytics/leaders", icon: Mic2 },
      { label: "Team Roster", href: "/admin/team", icon: Users },
    ],
  },
  {
    title: "Settings",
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

export function Sidebar({ isOpenMobile = false, onCloseMobile }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()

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

  const sidebarContent = (
    <div className="flex flex-col h-full bg-card text-foreground border-r border-border">
      {/* Top Brand Lockup (Pure White Sidebar + Deep Navy RIFF Lockup) */}
      <div className="px-5 py-4 border-b border-border/70 shrink-0 flex items-center justify-between gap-2">
        <Link
          href="/"
          onClick={onCloseMobile}
          className="inline-flex items-center gap-3 group"
        >
          <img
            src="/images/riff-icon-dark.png"
            alt="RIFF Logo"
            className="h-9 w-9 object-contain shrink-0 transition-transform group-hover:scale-105"
          />
          <span className="text-[21px] font-black tracking-[0.14em] text-[#0F254A] leading-none">
            RIFF
          </span>
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Categorized Navigation (Clean Bare Icons + Solid Deep Navy Active Pill) */}
      <nav
        aria-label="Main Sidebar Navigation"
        className="flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-3.5 py-4 space-y-4"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/75">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const active = isRouteActive(item.href)

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-xl text-xs transition-all",
                      active
                        ? "bg-[#0F254A] text-white font-semibold shadow-xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/70 font-medium"
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-4 h-4 shrink-0 transition-colors",
                        active ? "text-white" : "text-muted-foreground"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Log Out Button */}
      <div className="p-3.5 border-t border-border/70 shrink-0">
        <button
          type="button"
          onClick={handleLogOut}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl border border-border bg-secondary/40 text-foreground hover:bg-red-600 hover:border-red-600 hover:text-white transition-colors text-xs font-semibold cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen z-30">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Drawer Overlay */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#071327]/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[82vw] h-full shadow-2xl z-10">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  )
}

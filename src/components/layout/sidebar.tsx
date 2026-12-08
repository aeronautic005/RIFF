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
    <div className="flex flex-col h-full bg-[#0F254A] text-white border-r border-[#1B3A6B]">
      {/* Top Brand Lockup (Jobgio-style clean horizontal logo + wordmark) */}
      <div className="px-5 py-4 border-b border-white/10 shrink-0 flex items-center justify-between gap-2">
        <Link
          href="/"
          onClick={onCloseMobile}
          className="inline-flex items-center gap-3 group min-w-0"
        >
          <img
            src="/images/riff-icon.png"
            alt="RIFF Logo"
            className="h-10 w-10 object-contain shrink-0 transition-transform group-hover:scale-105"
          />
          <div className="min-w-0 leading-none">
            <span className="block text-[20px] font-black tracking-wide text-white leading-none">
              RIFF
            </span>
            <span className="block text-[8px] font-bold uppercase tracking-[0.14em] text-blue-200/70 mt-1 whitespace-nowrap">
              Rhythms in Fellowship &amp; Faith
            </span>
          </div>
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Categorized Navigation */}
      <nav
        aria-label="Main Sidebar Navigation"
        className="flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-3 py-3 space-y-3.5"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <div className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-blue-200/55">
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
                      "flex items-center gap-3 px-2.5 py-1.5 rounded-full text-xs transition-all",
                      active
                        ? "bg-white text-[#0F254A] font-semibold shadow-sm"
                        : "text-blue-100/80 hover:text-white hover:bg-white/10 font-medium"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors",
                        active
                          ? "bg-[#0F254A] text-white"
                          : "bg-white/10 text-blue-100"
                      )}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Log Out Button */}
      <div className="p-3.5 border-t border-white/10 shrink-0">
        <button
          type="button"
          onClick={handleLogOut}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-full bg-[#163261] border border-white/10 text-blue-100/90 hover:bg-red-600 hover:border-red-500 hover:text-white transition-colors text-xs font-semibold cursor-pointer"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10">
            <LogOut className="w-3.5 h-3.5" />
          </span>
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

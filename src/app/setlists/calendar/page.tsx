"use client"

import { useEffect, useState, useMemo } from "react"
import Link from "next/link"
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  User,
  Mic2,
  Music2,
  Sun,
  Feather,
  Plus,
  FileEdit,
  ArrowRight,
  Clock,
  X,
} from "lucide-react"
import { AppShell } from "@/components/layout/app-shell"
import { getSetlists, type FullSetlist } from "@/lib/setlists"
import { SetlistStatusBadge } from "@/components/setlist/setlist-status-badge"

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]

export default function SetlistsCalendarPage() {
  const [setlists, setSetlists] = useState<FullSetlist[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState<Date>(new Date(2026, 10, 1)) // Nov 2026
  const [focusedDate, setFocusedDate] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const data = await getSetlists()
      setSetlists(data)
      setLoading(false)
    }
    load()
  }, [])

  const year = selectedMonth.getFullYear()
  const month = selectedMonth.getMonth()

  const monthName = selectedMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  })

  const prevMonth = () => {
    setFocusedDate(null)
    setSelectedMonth(new Date(year, month - 1, 1))
  }

  const nextMonth = () => {
    setFocusedDate(null)
    setSelectedMonth(new Date(year, month + 1, 1))
  }

  // Filter setlists belonging to the selected month/year
  const monthSetlists = useMemo(() => {
    return setlists
      .filter((s) => {
        const d = new Date(s.service_date + "T00:00:00")
        return d.getFullYear() === year && d.getMonth() === month
      })
      .sort((a, b) => a.service_date.localeCompare(b.service_date))
  }, [setlists, year, month])

  const scheduledDateSet = useMemo(() => {
    return new Set(monthSetlists.map((s) => s.service_date))
  }, [monthSetlists])

  // Build real calendar day cells for the mini-month grid
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const cells: Array<{ day: number | null; dateStr: string | null; isSunday: boolean }> = []

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, dateStr: null, isSunday: false })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, "0")
      const dd = String(d).padStart(2, "0")
      const dateStr = `${year}-${mm}-${dd}`
      const isSunday = new Date(year, month, d).getDay() === 0
      cells.push({ day: d, dateStr, isSunday })
    }
    return cells
  }, [year, month])

  const totalSundaysInMonth = useMemo(
    () => calendarCells.filter((c) => c.day !== null && c.isSunday).length,
    [calendarCells]
  )

  const displayedSetlists = useMemo(() => {
    if (!focusedDate) return monthSetlists
    return monthSetlists.filter((s) => s.service_date === focusedDate)
  }, [monthSetlists, focusedDate])

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6 pb-8">
        {/* Clean Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Link href="/setlists" className="hover:text-foreground transition-colors">
                Setlists
              </Link>
              <span>/</span>
              <span className="text-foreground">Calendar</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Sunday Rotation Calendar
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Visual monthly schedule of song leaders, alternating drummers, and Sunday lineups.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/setlists"
              className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-full border border-border bg-card hover:bg-secondary transition text-foreground"
            >
              List View
            </Link>
            <Link
              href="/setlists/builder"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Build Setlist</span>
            </Link>
          </div>
        </div>

        {/* 2-Column Reconcept: Interactive Mini-Month Calendar (Left) + Connected Sunday Timeline (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-6 items-start">
          {/* LEFT RAIL: Real Interactive Month Grid + Rotation Summary */}
          <div className="space-y-4">
            {/* Interactive Month Calendar Card */}
            <div className="rounded-3xl border border-border bg-card p-5 shadow-xs space-y-4">
              {/* Month Switcher */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={prevMonth}
                  aria-label="Previous month"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-border bg-card hover:bg-secondary transition text-foreground cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <h2 className="text-sm font-extrabold tracking-tight text-foreground">
                  {monthName}
                </h2>

                <button
                  type="button"
                  onClick={nextMonth}
                  aria-label="Next month"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-border bg-card hover:bg-secondary transition text-foreground cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1 text-center">
                {WEEKDAYS.map((wd, idx) => (
                  <div
                    key={wd}
                    className={`text-[10px] font-bold uppercase tracking-wider py-1 ${
                      idx === 0 ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {wd}
                  </div>
                ))}
              </div>

              {/* Calendar Day Cells */}
              <div className="grid grid-cols-7 gap-1 text-center">
                {calendarCells.map((cell, idx) => {
                  if (!cell.day || !cell.dateStr) {
                    return <div key={`empty-${idx}`} className="h-9" />
                  }

                  const isScheduled = scheduledDateSet.has(cell.dateStr)
                  const isFocused = focusedDate === cell.dateStr

                  if (isScheduled) {
                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        onClick={() =>
                          setFocusedDate(isFocused ? null : cell.dateStr)
                        }
                        title={`Filter to ${cell.dateStr}`}
                        className={`relative h-9 w-9 mx-auto rounded-full text-xs font-extrabold transition flex items-center justify-center cursor-pointer ${
                          isFocused
                            ? "bg-primary text-primary-foreground ring-2 ring-primary/30 ring-offset-2 ring-offset-card scale-105"
                            : "bg-primary text-primary-foreground hover:opacity-90 shadow-2xs"
                        }`}
                      >
                        <span>{cell.day}</span>
                      </button>
                    )
                  }

                  if (cell.isSunday) {
                    return (
                      <Link
                        key={cell.dateStr}
                        href={`/setlists/builder?date=${cell.dateStr}`}
                        title={`Unscheduled Sunday (${cell.dateStr}) — click to schedule`}
                        className="h-9 w-9 mx-auto rounded-full border border-dashed border-border hover:border-primary/50 hover:bg-secondary/60 text-xs font-semibold text-foreground flex items-center justify-center transition"
                      >
                        {cell.day}
                      </Link>
                    )
                  }

                  return (
                    <div
                      key={cell.dateStr}
                      className="h-9 w-9 mx-auto rounded-full text-xs font-medium text-muted-foreground/70 flex items-center justify-center"
                    >
                      {cell.day}
                    </div>
                  )
                })}
              </div>

              {/* Compact Legend */}
              <div className="pt-3 border-t border-border/70 flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                  <span>Scheduled</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full border border-dashed border-muted-foreground" />
                  <span>Open Sunday</span>
                </span>
              </div>
            </div>

            {/* Monthly Rotation Snapshot Card */}
            <div className="rounded-3xl border border-border bg-card p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Month Summary
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-secondary border border-border text-[10px] font-bold text-foreground">
                  {monthSetlists.length} / {totalSundaysInMonth} Sundays
                </span>
              </div>

              {monthSetlists.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Click any dashed Sunday on the calendar above to schedule a service.
                </p>
              ) : (
                <div className="space-y-2">
                  {monthSetlists.map((s) => {
                    const d = new Date(s.service_date + "T00:00:00")
                    const shortLabel = d.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })
                    const isActive = focusedDate === s.service_date
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setFocusedDate(isActive ? null : s.service_date)}
                        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border text-left text-xs transition cursor-pointer ${
                          isActive
                            ? "border-primary bg-primary/5"
                            : "border-border/70 bg-secondary/35 hover:bg-secondary/70"
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-foreground block">{shortLabel}</span>
                          <span className="text-[11px] text-muted-foreground truncate block">
                            {s.song_leader_name || "Leader"} · {s.drummer_name || "Drums"}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-card border border-border text-[10px] font-bold text-foreground shrink-0">
                          {s.songs?.length || 0} songs
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Connected Vertical Sunday Rotation Timeline */}
          <div className="space-y-4">
            {/* Active Date Filter Chip (when a specific date is clicked on the mini-calendar) */}
            {focusedDate && (
              <div className="flex items-center justify-between px-4 py-2.5 rounded-full bg-card border border-border shadow-2xs text-xs">
                <span className="font-semibold text-foreground">
                  Showing service for <strong>{focusedDate}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setFocusedDate(null)}
                  className="inline-flex items-center gap-1 text-primary font-semibold hover:underline cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Show all in {monthName}</span>
                </button>
              </div>
            )}

            {loading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="h-48 rounded-3xl border border-border bg-card animate-pulse" />
                ))}
              </div>
            ) : displayedSetlists.length === 0 ? (
              <div className="text-center py-16 px-6 rounded-3xl border border-dashed border-border bg-card space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-secondary text-muted-foreground flex items-center justify-center mx-auto">
                  <CalendarIcon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-foreground">
                  No services scheduled for {monthName}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto">
                  Click any dashed Sunday in the calendar or build a new setlist to schedule this month.
                </p>
                <div className="pt-1">
                  <Link
                    href="/setlists/builder"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Schedule a Sunday Service</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="relative space-y-5">
                {/* Vertical Connecting Spine behind date nodes (visible on sm+) */}
                {displayedSetlists.length > 1 && (
                  <div className="hidden sm:block absolute left-6 top-10 bottom-10 w-px bg-border" />
                )}

                {displayedSetlists.map((setlist) => {
                  const dateObj = new Date(setlist.service_date + "T00:00:00")
                  const monthShort = dateObj
                    .toLocaleDateString("en-US", { month: "short" })
                    .toUpperCase()
                  const dayNum = dateObj.getDate()
                  const weekday = dateObj.toLocaleDateString("en-US", { weekday: "long" })
                  const songs = setlist.songs || []
                  const joyfulCount = songs.filter((s) => s.category === "joyful").length
                  const worshipCount = songs.filter((s) => s.category === "worship").length

                  return (
                    <div
                      key={setlist.id}
                      className="relative flex items-start gap-4"
                    >
                      {/* Timeline Date Node */}
                      <div className="hidden sm:flex flex-col items-center justify-center w-12 h-12 rounded-2xl bg-primary text-primary-foreground font-bold shrink-0 shadow-xs z-10 mt-1">
                        <span className="text-[10px] uppercase leading-none font-semibold opacity-80">
                          {monthShort}
                        </span>
                        <span className="text-lg font-extrabold leading-none mt-1">{dayNum}</span>
                      </div>

                      {/* Service Card */}
                      <div className="flex-1 rounded-3xl border border-border bg-card shadow-xs hover:border-primary/35 transition overflow-hidden">
                        {/* Card Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-4 border-b border-border/70 gap-3">
                          <div className="flex items-center gap-3">
                            {/* Mobile-only date tile */}
                            <div className="sm:hidden flex flex-col items-center justify-center w-11 h-11 rounded-2xl bg-primary text-primary-foreground font-bold shrink-0">
                              <span className="text-[9px] uppercase leading-none opacity-80">
                                {monthShort}
                              </span>
                              <span className="text-base font-extrabold leading-none mt-0.5">
                                {dayNum}
                              </span>
                            </div>

                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-extrabold text-base text-foreground">
                                  {weekday} Worship Service
                                </h3>
                                <SetlistStatusBadge status={setlist.status} />
                              </div>
                              <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                                <Clock className="w-3 h-3" />
                                <span>Rehearsal 9:00 AM · Live Service 2:30 PM</span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-start sm:self-auto">
                            <Link
                              href={`/setlists/builder?id=${setlist.id}`}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full border border-border bg-card hover:bg-secondary transition text-foreground"
                            >
                              <FileEdit className="w-3.5 h-3.5 text-muted-foreground" />
                              <span>Edit</span>
                            </Link>
                            <Link
                              href={`/setlists/${setlist.id}`}
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-full bg-primary text-primary-foreground hover:opacity-90 transition shadow-xs"
                            >
                              <span>View Setlist</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>

                        {/* Team Roster Strip */}
                        <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 border-b border-border/70 text-xs">
                          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-secondary/40 border border-border/70">
                            <div className="p-2 rounded-xl bg-primary text-primary-foreground shrink-0">
                              <User className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                                Song Leader
                              </p>
                              <p className="font-bold text-foreground truncate">
                                {setlist.song_leader_name || "Unassigned"}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-secondary/40 border border-border/70">
                            <div className="p-2 rounded-xl bg-primary text-primary-foreground shrink-0">
                              <Mic2 className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                                Backup Vocals
                              </p>
                              <p className="font-bold text-foreground truncate">
                                {setlist.backup_singer_name || "Solo"}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-secondary/40 border border-border/70">
                            <div className="p-2 rounded-xl bg-primary text-primary-foreground shrink-0">
                              <Music2 className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                                Drummer
                              </p>
                              <p className="font-bold text-foreground truncate">
                                {setlist.drummer_name || "Unassigned"}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Song Lineup */}
                        <div className="px-5 py-4 space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-foreground">
                              Song Lineup ({songs.length})
                            </span>
                            <span className="text-[11px] font-medium text-muted-foreground">
                              {joyfulCount} Joyful · {worshipCount} Worship
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {songs.map((song, idx) => {
                              const isJoyful = song.category === "joyful"
                              return (
                                <Link
                                  key={song.id || idx}
                                  href={`/songs/${song.song_id}`}
                                  className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-secondary/35 border border-border/70 hover:bg-secondary/70 transition text-xs"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-muted-foreground font-bold w-4 shrink-0">
                                      {idx + 1}.
                                    </span>
                                    {isJoyful ? (
                                      <Sun className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                    ) : (
                                      <Feather className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                    )}
                                    <span className="font-semibold text-foreground truncate">
                                      {song.title}
                                    </span>
                                  </div>
                                  <span className="px-2.5 py-0.5 rounded-full bg-card border border-border text-[11px] font-bold text-foreground shrink-0 ml-2">
                                    Key {song.assigned_key}
                                  </span>
                                </Link>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  )
}

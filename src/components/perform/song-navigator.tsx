"use client"

import { useState } from "react"
import type { LiveSong } from "./live-song-view"
import { ChevronLeft, ChevronRight, ListMusic, X } from "lucide-react"

interface SongNavigatorProps {
  songs: LiveSong[]
  currentIndex: number
  onSelectSong: (index: number) => void
  isStageDark?: boolean
}

export function SongNavigator({
  songs,
  currentIndex,
  onSelectSong,
  isStageDark = true,
}: SongNavigatorProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)

  const prevSong = songs[currentIndex - 1]
  const nextSong = songs[currentIndex + 1]

  return (
    <>
      <div
        className={`flex items-center justify-between gap-3 p-2.5 rounded-2xl border text-xs ${
          isStageDark
            ? "bg-[#0D1B35]/90 border-white/10"
            : "bg-card border-border/80 shadow-[0_1px_4px_rgba(15,37,74,0.04)]"
        }`}
      >
        {/* Prev Song */}
        <button
          type="button"
          disabled={!prevSong}
          onClick={() => onSelectSong(currentIndex - 1)}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border disabled:opacity-30 transition font-semibold truncate max-w-[160px] sm:max-w-[230px] cursor-pointer disabled:cursor-not-allowed ${
            isStageDark
              ? "border-white/10 bg-white/[0.04] hover:bg-white/10 text-slate-200"
              : "border-border/80 bg-background hover:bg-secondary text-foreground"
          }`}
          title={prevSong ? `Previous: ${prevSong.title}` : "First song"}
        >
          <ChevronLeft className="w-4 h-4 shrink-0" />
          <span className="truncate hidden sm:inline">
            {prevSong ? prevSong.title : "Start"}
          </span>
          <span className="sm:hidden">Prev</span>
        </button>

        {/* Setlist Drawer Toggle */}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition cursor-pointer ${
            isStageDark
              ? "bg-white text-[#071124] hover:bg-blue-50"
              : "bg-[#0F254A] text-white hover:opacity-90"
          }`}
        >
          <ListMusic className="w-4 h-4" />
          <span className="tabular-nums">
            {currentIndex + 1} of {songs.length}
          </span>
        </button>

        {/* Next Song */}
        <button
          type="button"
          disabled={!nextSong}
          onClick={() => onSelectSong(currentIndex + 1)}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border disabled:opacity-30 transition font-semibold truncate max-w-[160px] sm:max-w-[230px] cursor-pointer disabled:cursor-not-allowed ${
            isStageDark
              ? "border-white/10 bg-white/[0.04] hover:bg-white/10 text-slate-200"
              : "border-border/80 bg-background hover:bg-secondary text-foreground"
          }`}
          title={
            nextSong
              ? `Next: ${nextSong.title} (Key ${nextSong.assigned_key})`
              : "Last song"
          }
        >
          <span className="truncate hidden sm:inline">
            {nextSong ? `${nextSong.title} (${nextSong.assigned_key})` : "End"}
          </span>
          <span className="sm:hidden">Next</span>
          <ChevronRight className="w-4 h-4 shrink-0" />
        </button>
      </div>

      {/* Setlist Drawer / Modal */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto ${
              isStageDark
                ? "bg-[#0D1B35] border-white/15 text-white"
                : "bg-card border-border text-foreground"
            }`}
          >
            <div
              className={`flex items-center justify-between pb-3 border-b ${
                isStageDark ? "border-white/10" : "border-border"
              }`}
            >
              <div className="flex items-center gap-2">
                <ListMusic className="w-4 h-4" />
                <h3 className="font-bold text-sm">Service Setlist Lineup</h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className={`p-1.5 rounded-full transition cursor-pointer ${
                  isStageDark
                    ? "text-slate-400 hover:text-white hover:bg-white/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {songs.map((s, idx) => {
                const isCurrent = idx === currentIndex
                return (
                  <button
                    key={s.id || idx}
                    type="button"
                    onClick={() => {
                      onSelectSong(idx)
                      setDrawerOpen(false)
                    }}
                    className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                      isCurrent
                        ? isStageDark
                          ? "bg-white text-[#071124] border-white font-bold"
                          : "bg-[#0F254A] text-white border-[#0F254A] font-bold"
                        : isStageDark
                        ? "bg-white/[0.04] hover:bg-white/10 text-slate-200 border-white/10"
                        : "bg-background hover:bg-secondary text-foreground border-border/80"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-mono font-bold opacity-60 w-5">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs truncate font-bold">{s.title}</p>
                        <p className="text-[11px] opacity-65 truncate">{s.artist}</p>
                      </div>
                    </div>

                    <span
                      className={`font-mono font-bold text-xs px-2.5 py-0.5 rounded-lg shrink-0 ${
                        isCurrent
                          ? isStageDark
                            ? "bg-[#071124] text-white"
                            : "bg-white/20 text-white"
                          : isStageDark
                          ? "bg-white/10 text-white"
                          : "bg-[#0F254A] text-white"
                      }`}
                    >
                      {s.assigned_key}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

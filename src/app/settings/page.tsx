"use client"

import { useState, useEffect } from "react"
import { AppShell } from "@/components/layout/app-shell"
import { applyThemePreference } from "@/components/layout/theme-toggle"
import { Check, CheckCircle2, Send } from "lucide-react"

interface AppSettingsState {
  theme: "dark" | "light"
  practiceReminders: boolean
  setlistPublishedAlerts: boolean
  saturdayCheckAlerts: boolean
  keepScreenAwakeDefault: boolean
  showStageNotesByDefault: boolean
  chordFontSize: "standard" | "large"
}

interface TeamFeedbackEntry {
  id: string
  category: "song_request" | "feature" | "bug"
  message: string
  createdAt: string
}

const DEFAULT_SETTINGS: AppSettingsState = {
  theme: "light",
  practiceReminders: true,
  setlistPublishedAlerts: true,
  saturdayCheckAlerts: true,
  keepScreenAwakeDefault: true,
  showStageNotesByDefault: true,
  chordFontSize: "standard",
}

const SETTINGS_STORAGE_KEY = "worshipflow_settings_v1"
const THEME_STORAGE_KEY = "worshipflow_theme_v1"
const TEAM_FEEDBACK_KEY = "worshipflow_team_feedback_v1"

function PillToggle({
  checked,
  onToggle,
  label,
}: {
  checked: boolean
  onToggle: () => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
        checked ? "bg-primary" : "bg-muted-foreground/30"
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? "translate-x-4.5" : "translate-x-1"
        }`}
      />
    </button>
  )
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettingsState>(DEFAULT_SETTINGS)
  const [savedToast, setSavedToast] = useState(false)

  // Team feedback state
  const [fbCategory, setFbCategory] = useState<"song_request" | "feature" | "bug">("song_request")
  const [fbMessage, setFbMessage] = useState("")
  const [fbLogged, setFbLogged] = useState(false)
  const [fbEntries, setFbEntries] = useState<TeamFeedbackEntry[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY)
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) as "dark" | "light" | null
      if (raw) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...JSON.parse(raw),
          ...(savedTheme ? { theme: savedTheme } : {}),
        })
      } else if (savedTheme) {
        setSettings({ ...DEFAULT_SETTINGS, theme: savedTheme })
      }
      const rawFb = localStorage.getItem(TEAM_FEEDBACK_KEY)
      if (rawFb) setFbEntries(JSON.parse(rawFb))
    } catch {
      // keep defaults
    }
  }, [])

  const updateField = <K extends keyof AppSettingsState>(key: K, value: AppSettingsState[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
    if (key === "theme") {
      localStorage.setItem(THEME_STORAGE_KEY, value as string)
      applyThemePreference(value as "dark" | "light")
    }
  }

  const handleSaveAll = () => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
      localStorage.setItem(THEME_STORAGE_KEY, settings.theme)
      applyThemePreference(settings.theme)
      setSavedToast(true)
      setTimeout(() => setSavedToast(false), 2200)
    } catch (err) {
      console.error("Failed to save settings:", err)
    }
  }

  const handleResetDefaults = () => {
    setSettings(DEFAULT_SETTINGS)
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS))
    localStorage.setItem(THEME_STORAGE_KEY, DEFAULT_SETTINGS.theme)
    applyThemePreference(DEFAULT_SETTINGS.theme)
    setSavedToast(true)
    setTimeout(() => setSavedToast(false), 2000)
  }

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault()
    if (!fbMessage.trim()) return

    const newEntry: TeamFeedbackEntry = {
      id: `fb-${Date.now()}`,
      category: fbCategory,
      message: fbMessage.trim(),
      createdAt: new Date().toISOString(),
    }

    const updated = [newEntry, ...fbEntries].slice(0, 10)
    setFbEntries(updated)
    try {
      localStorage.setItem(TEAM_FEEDBACK_KEY, JSON.stringify(updated))
    } catch {}

    setFbMessage("")
    setFbLogged(true)
    setTimeout(() => setFbLogged(false), 2200)
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto pb-8">
        {/* Single Unified Split-Row Settings Surface */}
        <div className="rounded-3xl border border-border bg-card shadow-xs overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 sm:px-8 py-5 border-b border-border/80">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                System Settings
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Customize your interface theme, weekly reminders, and live stage display.
              </p>
            </div>

            {savedToast && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold animate-in fade-in duration-150">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Changes saved</span>
              </span>
            )}
          </div>

          <div className="divide-y divide-border/70 px-6 sm:px-8">
            {/* Row 1: Interface Theme (Visual Preview Cards) */}
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 py-6 items-start">
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-foreground">Interface theme</h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Select your preferred look for daylight planning or low-light sanctuary use.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 max-w-md">
                {/* Light Theme Preview */}
                <button
                  type="button"
                  onClick={() => updateField("theme", "light")}
                  className="group text-left space-y-2 cursor-pointer"
                >
                  <div
                    className={`relative h-24 rounded-2xl border-2 p-2 bg-[#F4F6FA] overflow-hidden transition ${
                      settings.theme === "light"
                        ? "border-primary ring-2 ring-primary/15"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="flex h-full gap-1.5">
                      <div className="w-8 rounded-lg bg-[#0F254A] p-1 space-y-1">
                        <div className="h-1.5 w-4 rounded-full bg-white/70" />
                        <div className="h-1 w-5 rounded-full bg-white/30" />
                        <div className="h-1 w-4 rounded-full bg-white/30" />
                      </div>
                      <div className="flex-1 rounded-lg bg-white border border-slate-200 p-1.5 space-y-1.5">
                        <div className="h-1.5 w-12 rounded-full bg-slate-300" />
                        <div className="grid grid-cols-2 gap-1">
                          <div className="h-5 rounded bg-slate-100" />
                          <div className="h-5 rounded bg-slate-100" />
                        </div>
                        <div className="h-4 rounded bg-slate-100" />
                      </div>
                    </div>
                    {settings.theme === "light" && (
                      <span className="absolute bottom-2 left-2 h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-foreground block">Light</span>
                </button>

                {/* Dark Stage Preview */}
                <button
                  type="button"
                  onClick={() => updateField("theme", "dark")}
                  className="group text-left space-y-2 cursor-pointer"
                >
                  <div
                    className={`relative h-24 rounded-2xl border-2 p-2 bg-[#070B14] overflow-hidden transition ${
                      settings.theme === "dark"
                        ? "border-primary ring-2 ring-primary/15"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="flex h-full gap-1.5">
                      <div className="w-8 rounded-lg bg-[#0F172A] border border-slate-800 p-1 space-y-1">
                        <div className="h-1.5 w-4 rounded-full bg-slate-300/70" />
                        <div className="h-1 w-5 rounded-full bg-slate-600" />
                        <div className="h-1 w-4 rounded-full bg-slate-600" />
                      </div>
                      <div className="flex-1 rounded-lg bg-[#0F172A] border border-slate-800 p-1.5 space-y-1.5">
                        <div className="h-1.5 w-12 rounded-full bg-slate-500" />
                        <div className="grid grid-cols-2 gap-1">
                          <div className="h-5 rounded bg-slate-800/90" />
                          <div className="h-5 rounded bg-slate-800/90" />
                        </div>
                        <div className="h-4 rounded bg-slate-800/90" />
                      </div>
                    </div>
                    {settings.theme === "dark" && (
                      <span className="absolute bottom-2 left-2 h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-foreground block">Dark Stage</span>
                </button>
              </div>
            </div>

            {/* Row 2: Keep Screen Awake */}
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 py-6 items-center">
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-foreground">Keep screen awake</h2>
                <p className="text-xs text-muted-foreground">
                  Prevent phone or tablet dimming during Live Mode.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <PillToggle
                  checked={settings.keepScreenAwakeDefault}
                  onToggle={() =>
                    updateField("keepScreenAwakeDefault", !settings.keepScreenAwakeDefault)
                  }
                  label="Keep screen awake"
                />
                <span className="text-xs font-medium text-muted-foreground">
                  {settings.keepScreenAwakeDefault ? "Enabled by default" : "Disabled"}
                </span>
              </div>
            </div>

            {/* Row 3: Arrangement Cues */}
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 py-6 items-center">
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-foreground">Arrangement cues</h2>
                <p className="text-xs text-muted-foreground">
                  Show band dynamic notes under the active section in Live Mode.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <PillToggle
                  checked={settings.showStageNotesByDefault}
                  onToggle={() =>
                    updateField("showStageNotesByDefault", !settings.showStageNotesByDefault)
                  }
                  label="Arrangement cues"
                />
                <span className="text-xs font-medium text-muted-foreground">
                  {settings.showStageNotesByDefault ? "Shown automatically" : "Hidden by default"}
                </span>
              </div>
            </div>

            {/* Row 4: Weekly Notifications */}
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 py-6 items-start">
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-foreground">Practice notifications</h2>
                <p className="text-xs text-muted-foreground">
                  Choose which weekly rehearsal reminders appear on this device.
                </p>
              </div>

              <div className="space-y-3 max-w-md">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-foreground">Mid-week practice reminders</p>
                    <p className="text-[11px] text-muted-foreground">Wednesday &amp; Friday nudges</p>
                  </div>
                  <PillToggle
                    checked={settings.practiceReminders}
                    onToggle={() => updateField("practiceReminders", !settings.practiceReminders)}
                    label="Mid-week practice reminders"
                  />
                </div>

                <div className="flex items-center justify-between gap-4 pt-3 border-t border-border/50">
                  <div>
                    <p className="text-xs font-semibold text-foreground">New setlist published</p>
                    <p className="text-[11px] text-muted-foreground">Alert when Sunday lineup goes live</p>
                  </div>
                  <PillToggle
                    checked={settings.setlistPublishedAlerts}
                    onToggle={() =>
                      updateField("setlistPublishedAlerts", !settings.setlistPublishedAlerts)
                    }
                    label="New setlist published"
                  />
                </div>

                <div className="flex items-center justify-between gap-4 pt-3 border-t border-border/50">
                  <div>
                    <p className="text-xs font-semibold text-foreground">Saturday readiness check</p>
                    <p className="text-[11px] text-muted-foreground">Reminder before Sunday 9:00 AM</p>
                  </div>
                  <PillToggle
                    checked={settings.saturdayCheckAlerts}
                    onToggle={() =>
                      updateField("saturdayCheckAlerts", !settings.saturdayCheckAlerts)
                    }
                    label="Saturday readiness check"
                  />
                </div>
              </div>
            </div>

            {/* Row 5: Chord Chart View (Visual Preview Cards) */}
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 py-6 items-start">
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-foreground">Chord sheet view</h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  How chord sheets and lyrics are sized for phones or music stands.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 max-w-md">
                {/* Standard View Preview */}
                <button
                  type="button"
                  onClick={() => updateField("chordFontSize", "standard")}
                  className="text-left space-y-2 cursor-pointer"
                >
                  <div
                    className={`relative h-24 rounded-2xl border-2 p-3 bg-secondary/25 overflow-hidden transition flex flex-col justify-center gap-1.5 ${
                      settings.chordFontSize === "standard"
                        ? "border-primary ring-2 ring-primary/15 bg-card"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="flex gap-2">
                      <span className="h-1.5 w-4 rounded-full bg-primary/70" />
                      <span className="h-1.5 w-6 rounded-full bg-primary/40" />
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted-foreground/25" />
                    <div className="flex gap-2 pt-0.5">
                      <span className="h-1.5 w-5 rounded-full bg-primary/70" />
                      <span className="h-1.5 w-4 rounded-full bg-primary/40" />
                    </div>
                    <div className="h-1.5 w-4/5 rounded-full bg-muted-foreground/25" />

                    {settings.chordFontSize === "standard" && (
                      <span className="absolute bottom-2 left-2 h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-foreground block">Standard</span>
                </button>

                {/* Large Stage Stand Preview */}
                <button
                  type="button"
                  onClick={() => updateField("chordFontSize", "large")}
                  className="text-left space-y-2 cursor-pointer"
                >
                  <div
                    className={`relative h-24 rounded-2xl border-2 p-3 bg-secondary/25 overflow-hidden transition flex flex-col justify-center gap-2 ${
                      settings.chordFontSize === "large"
                        ? "border-primary ring-2 ring-primary/15 bg-card"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="flex gap-2.5">
                      <span className="h-2.5 w-7 rounded-full bg-primary/80" />
                      <span className="h-2.5 w-8 rounded-full bg-primary/45" />
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-muted-foreground/30" />
                    <div className="h-2.5 w-3/4 rounded-full bg-muted-foreground/20" />

                    {settings.chordFontSize === "large" && (
                      <span className="absolute bottom-2 left-2 h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-foreground block">
                    Large (Stage Stand)
                  </span>
                </button>
              </div>
            </div>

            {/* Row 6: Team Requests & Feedback */}
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 py-6 items-start">
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-foreground">Team requests</h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Log a new song request, feature idea, or rehearsal issue.
                </p>
              </div>

              <div className="space-y-3 max-w-md">
                <form onSubmit={handleSubmitFeedback} className="space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: "song_request", label: "Song Request" },
                        { id: "feature", label: "Feature Idea" },
                        { id: "bug", label: "Report Issue" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFbCategory(opt.id)}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                          fbCategory === opt.id
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={fbMessage}
                      onChange={(e) => setFbMessage(e.target.value)}
                      placeholder="Suggest a song or share feedback..."
                      className="flex-1 h-9 px-3.5 rounded-full border border-border bg-secondary/25 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <button
                      type="submit"
                      disabled={!fbMessage.trim()}
                      className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 disabled:opacity-40 transition cursor-pointer shrink-0"
                    >
                      <Send className="w-3 h-3" />
                      <span>{fbLogged ? "Logged" : "Send"}</span>
                    </button>
                  </div>
                </form>

                {fbEntries.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {fbEntries.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-secondary/35 border border-border/70 text-xs"
                      >
                        <span className="truncate text-foreground font-medium">{item.message}</span>
                        <span className="text-[10px] text-muted-foreground capitalize shrink-0">
                          {item.category.replace("_", " ")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Clean Footer Action Bar */}
          <div className="flex items-center justify-end gap-2.5 px-6 sm:px-8 py-4 border-t border-border/80 bg-secondary/20">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="px-4 py-2 rounded-full border border-border bg-card text-xs font-semibold text-foreground hover:bg-secondary transition cursor-pointer"
            >
              Reset defaults
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              className="px-5 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition shadow-xs cursor-pointer"
            >
              Save changes
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  )
}

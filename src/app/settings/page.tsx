"use client"

import { useState, useEffect } from "react"
import { AppShell } from "@/components/layout/app-shell"
import { applyThemePreference } from "@/components/layout/theme-toggle"
import { TeamFeedbackCard } from "@/components/feedback/team-feedback-card"
import {
  Sun,
  Moon,
  Bell,
  Radio,
  CheckCircle2,
  Check,
  Smartphone,
  Type,
} from "lucide-react"

interface AppSettingsState {
  theme: "dark" | "light"
  practiceReminders: boolean
  setlistPublishedAlerts: boolean
  saturdayCheckAlerts: boolean
  keepScreenAwakeDefault: boolean
  showStageNotesByDefault: boolean
  chordFontSize: "standard" | "large"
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
    } catch {
      // keep defaults
    }
  }, [])

  const updateSetting = <K extends keyof AppSettingsState>(
    key: K,
    value: AppSettingsState[K]
  ) => {
    const next = { ...settings, [key]: value }
    setSettings(next)

    if (key === "theme") {
      localStorage.setItem(THEME_STORAGE_KEY, value as string)
      applyThemePreference(value as "dark" | "light")
    }

    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next))
      setSavedToast(true)
      setTimeout(() => setSavedToast(false), 1800)
    } catch (err) {
      console.error("Failed to save settings:", err)
    }
  }

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6 pb-8">
        {/* Clean Standalone Header */}
        <div className="flex items-end justify-between gap-3 px-1">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              System Settings
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Customize appearance, weekly practice reminders, and live stage preferences.
            </p>
          </div>

          {savedToast && (
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold animate-in fade-in duration-150 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Saved</span>
            </div>
          )}
        </div>

        {/* Theme & Appearance */}
        <section className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3 pb-3.5 border-b border-border/70">
            <div className="p-2 rounded-2xl bg-secondary text-foreground">
              <Sun className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">Theme &amp; Appearance</h2>
              <p className="text-xs text-muted-foreground">
                Choose the default look for rehearsal prep and daylight reading.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => updateSetting("theme", "dark")}
              className={`flex items-center justify-between gap-3 p-4 rounded-2xl border text-left transition cursor-pointer ${
                settings.theme === "dark"
                  ? "border-primary bg-primary/5 text-foreground"
                  : "border-border bg-secondary/25 text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`p-2 rounded-xl ${
                    settings.theme === "dark"
                      ? "bg-primary text-primary-foreground"
                      : "bg-card border border-border text-muted-foreground"
                  }`}
                >
                  <Moon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Dark Stage Theme</div>
                  <div className="text-[11px] text-muted-foreground">Low-light sanctuary friendly</div>
                </div>
              </div>
              {settings.theme === "dark" && (
                <span className="h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" />
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => updateSetting("theme", "light")}
              className={`flex items-center justify-between gap-3 p-4 rounded-2xl border text-left transition cursor-pointer ${
                settings.theme === "light"
                  ? "border-primary bg-primary/5 text-foreground"
                  : "border-border bg-secondary/25 text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`p-2 rounded-xl ${
                    settings.theme === "light"
                      ? "bg-primary text-primary-foreground"
                      : "bg-card border border-border text-muted-foreground"
                  }`}
                >
                  <Sun className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Light Theme</div>
                  <div className="text-[11px] text-muted-foreground">Bright daylight readability</div>
                </div>
              </div>
              {settings.theme === "light" && (
                <span className="h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" />
                </span>
              )}
            </button>
          </div>
        </section>

        {/* Practice & Setlist Notifications */}
        <section className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3 pb-3.5 border-b border-border/70">
            <div className="p-2 rounded-2xl bg-secondary text-foreground">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">Practice &amp; Setlist Notifications</h2>
              <p className="text-xs text-muted-foreground">
                Control which weekly worship reminders appear on this device.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-secondary/25">
              <div>
                <div className="text-xs font-bold text-foreground">Mid-week Practice Reminders</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Friendly nudges on Wednesday &amp; Friday before Sunday 9:00 AM rehearsal
                </div>
              </div>
              <PillToggle
                checked={settings.practiceReminders}
                onToggle={() => updateSetting("practiceReminders", !settings.practiceReminders)}
                label="Mid-week Practice Reminders"
              />
            </div>

            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-secondary/25">
              <div>
                <div className="text-xs font-bold text-foreground">New Setlist Published Alerts</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Notify when the weekly Song Leader publishes Sunday&apos;s lineup
                </div>
              </div>
              <PillToggle
                checked={settings.setlistPublishedAlerts}
                onToggle={() =>
                  updateSetting("setlistPublishedAlerts", !settings.setlistPublishedAlerts)
                }
                label="New Setlist Published Alerts"
              />
            </div>

            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-secondary/25">
              <div>
                <div className="text-xs font-bold text-foreground">Saturday Night Readiness Check</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Final reminder to mark practice status before Sunday morning
                </div>
              </div>
              <PillToggle
                checked={settings.saturdayCheckAlerts}
                onToggle={() => updateSetting("saturdayCheckAlerts", !settings.saturdayCheckAlerts)}
                label="Saturday Night Readiness Check"
              />
            </div>
          </div>
        </section>

        {/* Live Performance & Display */}
        <section className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3 pb-3.5 border-b border-border/70">
            <div className="p-2 rounded-2xl bg-secondary text-foreground">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">Live Performance &amp; Display</h2>
              <p className="text-xs text-muted-foreground">
                Default stage behavior when you open Live Mode on Sunday.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-secondary/25">
              <div>
                <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Keep Screen Awake in Live Mode</span>
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Prevent phone/tablet screen dimming during the 2:30 PM service
                </div>
              </div>
              <PillToggle
                checked={settings.keepScreenAwakeDefault}
                onToggle={() =>
                  updateSetting("keepScreenAwakeDefault", !settings.keepScreenAwakeDefault)
                }
                label="Keep Screen Awake in Live Mode"
              />
            </div>

            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-secondary/25">
              <div>
                <div className="text-xs font-bold text-foreground">
                  Show Arrangement Cues Automatically
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Display section dynamic notes (&quot;Drums build&quot;, &quot;Pad only&quot;) under the active section
                </div>
              </div>
              <PillToggle
                checked={settings.showStageNotesByDefault}
                onToggle={() =>
                  updateSetting("showStageNotesByDefault", !settings.showStageNotesByDefault)
                }
                label="Show Arrangement Cues Automatically"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-border bg-secondary/25">
              <div>
                <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Chord Chart Font Size</span>
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Adjust readability for music stands or tablets
                </div>
              </div>
              <select
                aria-label="Chord chart font size"
                value={settings.chordFontSize}
                onChange={(e) =>
                  updateSetting("chordFontSize", e.target.value as "standard" | "large")
                }
                className="h-9 px-3.5 rounded-full border border-border bg-card text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="standard">Standard</option>
                <option value="large">Large (Stage Stand)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Team Requests & Feedback */}
        <TeamFeedbackCard />
      </div>
    </AppShell>
  )
}

"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/layout/app-shell"
import { getCurrentUserProfile, updateUserProfile } from "@/lib/users"
import { signOut } from "@/lib/auth"
import { INSTRUMENTS, type UserProfile, type InstrumentType } from "@/types/database"
import { LogOut, Loader2, CheckCircle2, AlertCircle } from "lucide-react"

const LOCAL_PROFILE_KEY = "worshipflow_user_profile_v1"

const DEFAULT_LOCAL_PROFILE: UserProfile = {
  id: "aeron-id",
  name: "Aeron",
  email: "atsusariaeron05@gmail.com",
  phone: "",
  role: "admin",
  instrument: "Drums",
  vocal_range: "",
  avatar_url: null,
}

function loadLocalProfile(): UserProfile {
  if (typeof window === "undefined") return DEFAULT_LOCAL_PROFILE
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_KEY)
    if (!raw) return DEFAULT_LOCAL_PROFILE
    return { ...DEFAULT_LOCAL_PROFILE, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_LOCAL_PROFILE
  }
}

function saveLocalProfile(profile: UserProfile) {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile))
  } catch {}
}

export default function ProfilePage() {
  const router = useRouter()
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_LOCAL_PROFILE)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  // Form states
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [instrument, setInstrument] = useState<InstrumentType>("Drums")
  const [vocalRange, setVocalRange] = useState("")

  useEffect(() => {
    async function loadProfile() {
      try {
        const dbProfile = await getCurrentUserProfile()
        const resolved = dbProfile || loadLocalProfile()
        setProfile(resolved)
        setName(resolved.name || "")
        setEmail(resolved.email || "")
        setPhone(resolved.phone || "")
        setInstrument((resolved.instrument as InstrumentType) || "Drums")
        setVocalRange(resolved.vocal_range || "")
      } catch {
        const local = loadLocalProfile()
        setProfile(local)
        setName(local.name || "")
        setEmail(local.email || "")
        setPhone(local.phone || "")
        setInstrument((local.instrument as InstrumentType) || "Drums")
        setVocalRange(local.vocal_range || "")
      } finally {
        setLoading(false)
      }
    }
    loadProfile()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    const updatedProfile: UserProfile = {
      ...profile,
      name: name.trim() || profile.name,
      email: email.trim() || profile.email,
      phone: phone.trim() || null,
      instrument,
      vocal_range: vocalRange.trim() || null,
    }

    // Always persist locally so edits work smoothly even before Supabase Auth/tables are active
    saveLocalProfile(updatedProfile)
    setProfile(updatedProfile)

    try {
      await updateUserProfile(profile.id, {
        name: updatedProfile.name,
        phone: updatedProfile.phone,
        instrument: updatedProfile.instrument,
        vocal_range: updatedProfile.vocal_range,
      })
    } catch {
      // Local persistence already succeeded
    }

    setMessage({ type: "success", text: "Profile changes saved" })
    setTimeout(() => setMessage(null), 2500)
    setSaving(false)
  }

  const handleReset = () => {
    setName(profile.name || "")
    setEmail(profile.email || "")
    setPhone(profile.phone || "")
    setInstrument((profile.instrument as InstrumentType) || "Drums")
    setVocalRange(profile.vocal_range || "")
    setMessage(null)
  }

  const handleSignOut = async () => {
    try {
      await signOut()
      router.push("/login")
      router.refresh()
    } catch (err) {
      console.error("Sign out failed:", err)
    }
  }

  if (loading) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </AppShell>
    )
  }

  const roleLabel =
    profile.role === "admin"
      ? "Admin / MD"
      : profile.role === "song_leader"
      ? "Song Leader"
      : "Member"

  const initials = name ? name.trim().substring(0, 2).toUpperCase() : "WF"

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto pb-8">
        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-border bg-card shadow-xs overflow-hidden"
        >
          {/* Top Identity Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 sm:px-8 py-6 border-b border-border/80">
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground font-extrabold text-lg shrink-0 shadow-xs">
                {initials}
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl font-extrabold tracking-tight text-foreground truncate">
                    {name || "Musician"}
                  </h1>
                  <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground">
                    {roleLabel}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {email || "No email linked"} · {instrument}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
              {message && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold animate-in fade-in duration-150 ${
                    message.type === "success"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-red-50 border-red-200 text-red-700"
                  }`}
                >
                  {message.type === "success" ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5" />
                  )}
                  <span>{message.text}</span>
                </span>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-border bg-card text-xs font-semibold text-muted-foreground hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Clean Split-Row Profile Fields */}
          <div className="divide-y divide-border/70 px-6 sm:px-8">
            {/* Full Name */}
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 py-6 items-center">
              <div className="space-y-0.5">
                <label htmlFor="profile-name" className="text-sm font-bold text-foreground block">
                  Full name
                </label>
                <p className="text-xs text-muted-foreground">
                  Displayed on setlists, practice check-ins, and live stage sync.
                </p>
              </div>
              <input
                id="profile-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your display name"
                className="w-full max-w-md h-10 px-4 rounded-2xl border border-border bg-secondary/25 text-xs sm:text-sm font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* Email Address */}
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 py-6 items-center">
              <div className="space-y-0.5">
                <label htmlFor="profile-email" className="text-sm font-bold text-foreground block">
                  Email address
                </label>
                <p className="text-xs text-muted-foreground">
                  Used for account sign-in and church roster identification.
                </p>
              </div>
              <input
                id="profile-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@worship.church"
                className="w-full max-w-md h-10 px-4 rounded-2xl border border-border bg-secondary/25 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* Phone Number */}
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 py-6 items-center">
              <div className="space-y-0.5">
                <label htmlFor="profile-phone" className="text-sm font-bold text-foreground block">
                  Phone number
                </label>
                <p className="text-xs text-muted-foreground">
                  Optional contact number for rehearsal call-time updates.
                </p>
              </div>
              <input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+63 912 345 6789"
                className="w-full max-w-md h-10 px-4 rounded-2xl border border-border bg-secondary/25 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* Primary Instrument / Role */}
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 py-6 items-center">
              <div className="space-y-0.5">
                <label htmlFor="profile-instrument" className="text-sm font-bold text-foreground block">
                  Primary instrument
                </label>
                <p className="text-xs text-muted-foreground">
                  Your main role in the Sunday worship band rotation.
                </p>
              </div>
              <select
                id="profile-instrument"
                value={instrument}
                onChange={(e) => setInstrument(e.target.value as InstrumentType)}
                className="w-full max-w-md h-10 px-4 rounded-2xl border border-border bg-secondary/25 text-xs sm:text-sm font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                {INSTRUMENTS.map((inst) => (
                  <option key={inst} value={inst}>
                    {inst}
                  </option>
                ))}
              </select>
            </div>

            {/* Vocal Range / Notes */}
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 py-6 items-center">
              <div className="space-y-0.5">
                <label htmlFor="profile-vocal" className="text-sm font-bold text-foreground block">
                  Vocal range &amp; notes
                </label>
                <p className="text-xs text-muted-foreground">
                  Optional singing register or instrument setup reminders.
                </p>
              </div>
              <input
                id="profile-vocal"
                type="text"
                value={vocalRange}
                onChange={(e) => setVocalRange(e.target.value)}
                placeholder="e.g. Alto (C4 - F5), Tenor, or Drum kit cue notes"
                className="w-full max-w-md h-10 px-4 rounded-2xl border border-border bg-secondary/25 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          {/* Clean Footer Action Bar */}
          <div className="flex items-center justify-end gap-2.5 px-6 sm:px-8 py-4 border-t border-border/80 bg-secondary/20">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-full border border-border bg-card text-xs font-semibold text-foreground hover:bg-secondary transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <span>Save changes</span>}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  )
}

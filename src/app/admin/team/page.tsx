"use client"

import { useState, useEffect, useMemo } from "react"
import { AppShell } from "@/components/layout/app-shell"
import { getAllTeamMembers, updateUserProfile } from "@/lib/users"
import { getSavedInviteCode, generateInviteCode, saveInviteCode } from "@/lib/onboarding"
import {
  INSTRUMENTS,
  type UserProfile,
  type UserRole,
  type InstrumentType,
} from "@/types/database"
import {
  InteractiveStagePlot,
  getMemberStageZone,
  type StageZoneId,
} from "@/components/team/interactive-stage-plot"
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  UserPlus,
  Check,
  RefreshCw,
  Search,
  X,
} from "lucide-react"

const LOCAL_ROSTER_KEY = "worshipflow_team_roster_v1"

// Real church worship team lineup
const INITIAL_TEAM_ROSTER: UserProfile[] = [
  { id: "france-id", name: "France", email: "france@worship.church", role: "song_leader", instrument: "Vocals", vocal_range: null, avatar_url: null },
  { id: "maegan-id", name: "Maegan", email: "maegan@worship.church", role: "song_leader", instrument: "Vocals", vocal_range: null, avatar_url: null },
  { id: "deanne-id", name: "Deanne", email: "deanne@worship.church", role: "song_leader", instrument: "Vocals", vocal_range: null, avatar_url: null },
  { id: "argel-id", name: "Argel", email: "argel@worship.church", role: "song_leader", instrument: "Vocals", vocal_range: null, avatar_url: null },
  { id: "andrei-id", name: "Andrei", email: "andrei@worship.church", role: "song_leader", instrument: "Vocals", vocal_range: null, avatar_url: null },
  { id: "roxh-id", name: "Roxh", email: "roxh@worship.church", role: "song_leader", instrument: "Vocals", vocal_range: null, avatar_url: null },
  { id: "aeron-id", name: "Aeron", email: "atsusariaeron05@gmail.com", role: "admin", instrument: "Drums", vocal_range: null, avatar_url: null },
  { id: "kyle-id", name: "Kyle", email: "kyle@worship.church", role: "member", instrument: "Drums", vocal_range: null, avatar_url: null },
  { id: "dave-id", name: "Dave", email: "dave@worship.church", role: "member", instrument: "Keyboard 1", vocal_range: null, avatar_url: null },
  { id: "rym-id", name: "Rym", email: "rym@worship.church", role: "member", instrument: "Keyboard 2", vocal_range: null, avatar_url: null },
  { id: "lowell-id", name: "Lowell", email: "lowell@worship.church", role: "admin", instrument: "Bass Guitar", vocal_range: null, avatar_url: null },
  { id: "morley-id", name: "Morley", email: "morley@worship.church", role: "member", instrument: "Electric Guitar", vocal_range: null, avatar_url: null },
  { id: "ned-id", name: "Ned", email: "ned@worship.church", role: "member", instrument: "Acoustic Guitar", vocal_range: null, avatar_url: null },
]

function loadLocalRoster(): UserProfile[] {
  if (typeof window === "undefined") return INITIAL_TEAM_ROSTER
  try {
    const raw = localStorage.getItem(LOCAL_ROSTER_KEY)
    if (!raw) return INITIAL_TEAM_ROSTER
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_TEAM_ROSTER
  } catch {
    return INITIAL_TEAM_ROSTER
  }
}

function saveLocalRoster(roster: UserProfile[]) {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(LOCAL_ROSTER_KEY, JSON.stringify(roster))
  } catch {}
}

export default function AdminTeamPage() {
  const [members, setMembers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [inviteCode, setInviteCode] = useState("WORSHIP-SUNDAY-2026")
  const [copiedInvite, setCopiedInvite] = useState(false)
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState<"all" | "vocals" | "band" | "admins">("all")
  const [selectedZone, setSelectedZone] = useState<StageZoneId>("all")

  useEffect(() => {
    setInviteCode(getSavedInviteCode())
  }, [])

  useEffect(() => {
    async function loadData() {
      try {
        const dbMembers = await getAllTeamMembers()
        if (dbMembers && dbMembers.length > 0) {
          setMembers(dbMembers)
        } else {
          setMembers(loadLocalRoster())
        }
      } catch (err) {
        console.error("Failed to load team data:", err)
        setMembers(loadLocalRoster())
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setStatusMsg({ type, text })
    setTimeout(() => setStatusMsg(null), 3000)
  }

  const handleCopyInviteLink = () => {
    const url = `${window.location.origin}/onboard?code=${inviteCode}`
    navigator.clipboard.writeText(url)
    setCopiedInvite(true)
    setTimeout(() => setCopiedInvite(false), 2000)
  }

  const handleRotateCode = () => {
    const next = generateInviteCode("WORSHIP")
    setInviteCode(next)
    saveInviteCode(next)
    showToast(`Invite code rotated to ${next}`)
  }

  const handleRoleChange = async (memberId: string, newRole: UserRole) => {
    setUpdatingId(memberId)

    setMembers((prev) => {
      const updated = prev.map((m) => (m.id === memberId ? { ...m, role: newRole } : m))
      saveLocalRoster(updated)
      return updated
    })

    await updateUserProfile(memberId, { role: newRole })
    showToast("Team member role updated.")
    setUpdatingId(null)
  }

  const handleInstrumentChange = async (memberId: string, newInstrument: InstrumentType) => {
    setUpdatingId(memberId)

    setMembers((prev) => {
      const updated = prev.map((m) =>
        m.id === memberId ? { ...m, instrument: newInstrument } : m
      )
      saveLocalRoster(updated)
      return updated
    })

    await updateUserProfile(memberId, { instrument: newInstrument })
    showToast("Primary instrument updated on stage plot.")
    setUpdatingId(null)
  }

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return members.filter((m) => {
      if (selectedZone !== "all" && getMemberStageZone(m.instrument) !== selectedZone) {
        return false
      }
      if (roleFilter === "vocals" && m.instrument !== "Vocals") return false
      if (roleFilter === "band" && m.instrument === "Vocals") return false
      if (roleFilter === "admins" && m.role !== "admin") return false
      if (q) {
        return (
          m.name.toLowerCase().includes(q) ||
          (m.email || "").toLowerCase().includes(q) ||
          (m.instrument || "").toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [members, search, roleFilter, selectedZone])

  if (loading) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6 pb-8">
        {/* Clean Minimal Header + Invite Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Worship Team Roster
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Visualize stage positions, manage permissions, and update primary instrument assignments.
            </p>
          </div>

          {/* Team Invite Bar */}
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={handleRotateCode}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-border bg-card text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary transition cursor-pointer shadow-2xs"
              title="Click to generate a new invite code"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{inviteCode}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition shadow-xs cursor-pointer"
            >
              {copiedInvite ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Invite Link Copied!</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Invite Member</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* SIGNATURE ELEMENT: Interactive Worship Stage Plot */}
        <InteractiveStagePlot
          members={members}
          selectedZone={selectedZone}
          onSelectZone={(z) => {
            setSelectedZone(z)
            if (z !== "all") setRoleFilter("all")
          }}
        />

        {/* Feedback Toast */}
        {statusMsg && (
          <div
            className={`flex items-center gap-2 px-4 py-3 rounded-2xl border text-xs font-semibold ${
              statusMsg.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {statusMsg.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Search & Role Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team member by name, email, or instrument..."
              className="w-full h-10 pl-9 pr-4 rounded-full border border-border bg-card text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {selectedZone !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedZone("all")}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full border border-primary/40 bg-card text-xs font-semibold text-foreground hover:bg-secondary transition cursor-pointer"
              >
                <span className="capitalize">{selectedZone}</span>
                <X className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            )}

            <div className="inline-flex rounded-full border border-border bg-card p-1 text-xs shadow-2xs">
              {(
                [
                  { id: "all", label: `All (${members.length})` },
                  { id: "vocals", label: "Vocals" },
                  { id: "band", label: "Band" },
                  { id: "admins", label: "Admins" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setRoleFilter(tab.id)
                    if (tab.id !== "all") setSelectedZone("all")
                  }}
                  className={`px-3.5 py-1.5 rounded-full font-semibold transition cursor-pointer ${
                    roleFilter === tab.id && selectedZone === "all"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Clean Roster Directory Card */}
        <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-border/70 flex items-center justify-between gap-2">
            <span className="font-extrabold text-sm text-foreground">
              Team Directory ({filteredMembers.length})
            </span>
            <span className="text-[11px] font-medium text-muted-foreground">
              Instrument &amp; role changes save automatically
            </span>
          </div>

          {filteredMembers.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              No team members match your current filter.
            </div>
          ) : (
            <div className="divide-y divide-border/70">
              {filteredMembers.map((member) => (
                <div
                  key={member.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-secondary/25 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-extrabold text-xs shrink-0 shadow-2xs">
                      {member.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-foreground truncate">
                          {member.name}
                        </span>
                        {member.role === "admin" && (
                          <span className="text-[10px] uppercase font-extrabold px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground">
                            Admin / MD
                          </span>
                        )}
                        {member.role === "song_leader" && (
                          <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-secondary border border-border text-foreground">
                            Song Leader
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {member.email}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap shrink-0">
                    {/* Instrument Selector */}
                    <select
                      aria-label={`Instrument for ${member.name}`}
                      value={member.instrument || "Vocals"}
                      disabled={updatingId === member.id}
                      onChange={(e) =>
                        handleInstrumentChange(member.id, e.target.value as InstrumentType)
                      }
                      className="h-9 w-[158px] px-3.5 rounded-full border border-border bg-secondary/40 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                    >
                      {INSTRUMENTS.map((inst) => (
                        <option key={inst} value={inst}>
                          {inst}
                        </option>
                      ))}
                    </select>

                    {/* Role Selector */}
                    <select
                      aria-label={`Role for ${member.name}`}
                      value={member.role || "member"}
                      disabled={updatingId === member.id}
                      onChange={(e) => handleRoleChange(member.id, e.target.value as UserRole)}
                      className="h-9 w-[132px] px-3.5 rounded-full border border-border bg-secondary/40 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                    >
                      <option value="member">Member</option>
                      <option value="song_leader">Song Leader</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  )
}

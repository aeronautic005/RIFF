"use client"

import { useState, useEffect, useMemo } from "react"
import { AppShell } from "@/components/layout/app-shell"
import { getLeaderHistoryStats, type LeaderAnalyticsStat } from "@/lib/analytics"
import { LeaderStatsCard } from "@/components/analytics/leader-stats-card"
import { Mic2, Loader2 } from "lucide-react"

export default function LeaderAnalyticsPage() {
  const [leaders, setLeaders] = useState<LeaderAnalyticsStat[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const data = await getLeaderHistoryStats()
        setLeaders(data)
      } catch (err) {
        console.error("Failed to load leader analytics:", err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const teamSummary = useMemo(() => {
    const totalServices = leaders.reduce((acc, l) => acc + l.totalServicesLed, 0)
    const keyCounts: Record<string, number> = {}
    for (const l of leaders) {
      for (const pk of l.preferredKeys) {
        keyCounts[pk.key] = (keyCounts[pk.key] || 0) + pk.count
      }
    }
    const topGlobalKey = Object.entries(keyCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "G"

    return {
      leaderCount: leaders.length,
      totalServices,
      topGlobalKey,
    }
  }, [leaders])

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6 pb-8">
        {/* Clean Page Header */}
        <div className="space-y-1 px-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Leader Keys
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Vocal rotation insights, comfortable singing keys, and repertoire history per song leader.
          </p>
        </div>

        {/* Team Rotation Summary Card */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-xs">
              <Mic2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-foreground">
                {teamSummary.leaderCount} Rotating Vocal Song Leaders
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                France, Maegan, Deanne, Argel, Andrei, and Roxh alternate weekly lead &amp; backup duties.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="px-4 py-2 rounded-full bg-secondary/60 border border-border text-xs">
              <span className="text-muted-foreground mr-1.5">Top Team Key</span>
              <span className="font-extrabold text-primary">{teamSummary.topGlobalKey}</span>
            </div>
            <div className="px-4 py-2 rounded-full bg-secondary/60 border border-border text-xs">
              <span className="text-muted-foreground mr-1.5">Services</span>
              <span className="font-extrabold text-foreground">{teamSummary.totalServices}</span>
            </div>
          </div>
        </div>

        {/* Leader Cards Grid */}
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {leaders.map((leader) => (
              <LeaderStatsCard key={leader.leaderName} leader={leader} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  )
}

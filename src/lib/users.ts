import { createClient, isSupabaseConfigured } from "@/lib/supabase/client"
import { cachedFetch, invalidateCache, withTimeout } from "@/lib/cache"
import type { UserProfile, UserRole, InstrumentType } from "@/types/database"

export async function getCurrentUserProfile(): Promise<UserProfile | null> {
  if (!isSupabaseConfigured()) return null
  return cachedFetch("users:current", async () => {
    try {
      const supabase = createClient()
      const userRes = await withTimeout(
        supabase.auth.getUser(),
        { data: { user: null }, error: null } as any,
        2000
      )
      const user = userRes?.data?.user
      if (!user) return null

      const profileRes = await withTimeout(
        Promise.resolve(supabase.from("profiles").select("*").eq("id", user.id).single()),
        { data: null, error: new Error("timeout") } as any,
        2000
      )

      if (profileRes.error || !profileRes.data) {
        return {
          id: user.id,
          name: user.user_metadata?.name || user.email?.split("@")[0] || "Musician",
          email: user.email || "",
          role: (user.user_metadata?.role as UserRole) || "member",
          instrument: (user.user_metadata?.instrument as InstrumentType) || "Vocals",
          vocal_range: null,
          avatar_url: user.user_metadata?.avatar_url || null,
        }
      }

      return profileRes.data as UserProfile
    } catch {
      return null
    }
  })
}

export async function getAllTeamMembers(): Promise<UserProfile[]> {
  if (!isSupabaseConfigured()) return []
  return cachedFetch("users:all", async () => {
    try {
      const supabase = createClient()
      const res = await withTimeout(
        Promise.resolve(supabase.from("profiles").select("*").order("name", { ascending: true })),
        { data: null, error: new Error("timeout") } as any,
        1000
      )
      if (res.error || !res.data) return []
      return res.data as UserProfile[]
    } catch {
      return []
    }
  })
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<UserProfile>
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient()
  const { error } = await supabase
    .from("profiles")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId)

  if (error) {
    return { success: false, error: error.message }
  }

  invalidateCache("users:")
  return { success: true }
}

export async function getTeamSongLeaders(): Promise<UserProfile[]> {
  if (!isSupabaseConfigured()) return []
  return cachedFetch("users:leaders", async () => {
    try {
      const supabase = createClient()
      const res = await withTimeout(
        Promise.resolve(
          supabase
            .from("profiles")
            .select("*")
            .in("role", ["song_leader", "admin"])
            .order("name", { ascending: true })
        ),
        { data: null, error: new Error("timeout") } as any,
        1000
      )
      if (res.error || !res.data) return []
      return res.data as UserProfile[]
    } catch {
      return []
    }
  })
}

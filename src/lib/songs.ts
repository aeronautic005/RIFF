import { createClient, isSupabaseConfigured } from "@/lib/supabase/client"
import { cachedFetch, invalidateCache, withTimeout } from "@/lib/cache"
import type { Song, SongCategory, SongSection } from "@/types/database"

// Pre-seeded songs from the church worship team's active rotation
export const DEFAULT_CHURCH_SONGS: Song[] = [
  {
    id: "s1",
    title: "Thank God I'm Free",
    artist: "The Nelons",
    original_key: "G",
    bpm: 128,
    category: "joyful",
    language: "English",
    reference_url: "https://www.youtube.com",
    lyrics: "Through blood and grace, my soul is redeemed...",
    created_at: new Date().toISOString(),
  },
  {
    id: "s2",
    title: "Ako'y Nagtitiwala Sa'yo",
    artist: "Faithmusic Manila",
    original_key: "D",
    bpm: 115,
    category: "joyful",
    language: "Tagalog",
    reference_url: "https://www.youtube.com",
    lyrics: "Ako'y nagtitiwala sa'yo, Panginoon aking Diyos...",
    created_at: new Date().toISOString(),
  },
  {
    id: "s3",
    title: "Araw-Araw",
    artist: "Victory Worship",
    original_key: "E",
    bpm: 125,
    category: "joyful",
    language: "Tagalog",
    reference_url: "https://www.youtube.com",
    lyrics: "Araw-araw magpupuri, araw-araw aawit...",
    created_at: new Date().toISOString(),
  },
  {
    id: "s4",
    title: "Awit ng Pagsamba",
    artist: "Rommel Guevara",
    original_key: "E",
    bpm: 120,
    category: "joyful",
    language: "Tagalog",
    reference_url: "https://www.youtube.com",
    lyrics: "Purihin ang Panginoon, magpasalamat sa Kanya...",
    created_at: new Date().toISOString(),
  },
  {
    id: "s5",
    title: "Holy Forever",
    artist: "Chris Tomlin / CeCe Winans",
    original_key: "Ab",
    bpm: 72,
    category: "worship",
    language: "English",
    reference_url: "https://www.youtube.com",
    lyrics: "A thousand generations falling in that wonder...",
    created_at: new Date().toISOString(),
  },
  {
    id: "s6",
    title: "Jesus Be The Center",
    artist: "Israel Houghton",
    original_key: "D",
    bpm: 68,
    category: "worship",
    language: "English",
    reference_url: "https://www.youtube.com",
    lyrics: "Jesus be the center, be my source, be my light...",
    created_at: new Date().toISOString(),
  },
  {
    id: "s7",
    title: "Shout To The Lord",
    artist: "Hillsong Worship",
    original_key: "A",
    bpm: 76,
    category: "worship",
    language: "English",
    reference_url: "https://www.youtube.com",
    lyrics: "My Jesus, my Savior, Lord there is none like You...",
    created_at: new Date().toISOString(),
  },
  {
    id: "s8",
    title: "I Trust In God",
    artist: "Elevation Worship",
    original_key: "C",
    bpm: 74,
    category: "worship",
    language: "English",
    reference_url: "https://www.youtube.com",
    lyrics: "Blessed assurance, Jesus is mine...",
    created_at: new Date().toISOString(),
  },
  {
    id: "s9",
    title: "Hesus Dakila Ka",
    artist: "Musikatha",
    original_key: "D",
    bpm: 118,
    category: "joyful",
    language: "Tagalog",
    reference_url: "https://www.youtube.com",
    lyrics: "Hesus dakila Ka sa lahat ng panahon...",
    created_at: new Date().toISOString(),
  },
  {
    id: "s10",
    title: "Heart of Worship",
    artist: "Matt Redman",
    original_key: "D",
    bpm: 70,
    category: "worship",
    language: "English",
    reference_url: "https://www.youtube.com",
    lyrics: "When the music fades, all is stripped away...",
    created_at: new Date().toISOString(),
  },
]

async function fetchAllSongsRaw(): Promise<Song[]> {
  if (!isSupabaseConfigured()) {
    return applyLocalOverrides(DEFAULT_CHURCH_SONGS)
  }

  return cachedFetch("songs:all", async () => {
    const fallback = applyLocalOverrides(DEFAULT_CHURCH_SONGS)
    try {
      const supabase = createClient()
      const result = await withTimeout(
        Promise.resolve(supabase.from("songs").select("*").order("title", { ascending: true })),
        { data: null, error: new Error("timeout") } as any,
        2200
      )

      if (result.error || !result.data || result.data.length === 0) {
        return fallback
      }

      return applyLocalOverrides(result.data as Song[])
    } catch {
      return fallback
    }
  })
}

export async function getSongs(filter?: {
  category?: SongCategory
  search?: string
  key?: string
}): Promise<Song[]> {
  let result = await fetchAllSongsRaw()

  if (filter?.category) {
    result = result.filter((s) => s.category === filter.category)
  }

  if (filter?.key) {
    result = result.filter((s) => s.original_key === filter.key)
  }

  if (filter?.search && filter.search.trim()) {
    const searchLower = filter.search.trim().toLowerCase()
    result = result.filter(
      (s) =>
        s.title.toLowerCase().includes(searchLower) ||
        s.artist.toLowerCase().includes(searchLower)
    )
  }

  return result
}

const LOCAL_SONG_OVERRIDES_KEY = "worshipflow_song_overrides_v1"

export function getLocalSongOverrides(): Record<string, Partial<Song>> {
  if (typeof window === "undefined") return {}
  try {
    const raw = localStorage.getItem(LOCAL_SONG_OVERRIDES_KEY)
    return raw ? (JSON.parse(raw) as Record<string, Partial<Song>>) : {}
  } catch {
    return {}
  }
}

function saveLocalSongOverride(id: string, updates: Partial<Song>) {
  if (typeof window === "undefined") return
  try {
    const existing = getLocalSongOverrides()
    existing[id] = {
      ...(existing[id] || {}),
      ...updates,
      updated_at: new Date().toISOString(),
    }
    localStorage.setItem(LOCAL_SONG_OVERRIDES_KEY, JSON.stringify(existing))
  } catch {}
}

function applyLocalOverrides(songs: Song[]): Song[] {
  const overrides = getLocalSongOverrides()
  return songs.map((s) => (overrides[s.id] ? { ...s, ...overrides[s.id] } : s))
}

function applyLocalOverrideSingle(song: Song | null): Song | null {
  if (!song) return null
  const overrides = getLocalSongOverrides()
  return overrides[song.id] ? { ...song, ...overrides[song.id] } : song
}

function filterDefaultSongs(filter?: {
  category?: SongCategory
  search?: string
  key?: string
}): Song[] {
  let result = applyLocalOverrides(DEFAULT_CHURCH_SONGS)

  if (filter?.category) {
    result = result.filter((s) => s.category === filter.category)
  }

  if (filter?.key) {
    result = result.filter((s) => s.original_key === filter.key)
  }

  if (filter?.search && filter.search.trim()) {
    const searchLower = filter.search.trim().toLowerCase()
    result = result.filter(
      (s) =>
        s.title.toLowerCase().includes(searchLower) ||
        s.artist.toLowerCase().includes(searchLower)
    )
  }

  return result
}

export async function getSongById(id: string): Promise<Song | null> {
  const all = await fetchAllSongsRaw()
  const found = all.find((s) => s.id === id)
  if (found) return applyLocalOverrideSingle(found)

  if (!isSupabaseConfigured()) {
    return applyLocalOverrideSingle(DEFAULT_CHURCH_SONGS.find((s) => s.id === id) || null)
  }
  try {
    const supabase = createClient()
    const result = await withTimeout(
      Promise.resolve(supabase.from("songs").select("*").eq("id", id).single()),
      { data: null, error: new Error("timeout") } as any,
      2200
    )

    if (result.error || !result.data) {
      const fallback = DEFAULT_CHURCH_SONGS.find((s) => s.id === id) || null
      return applyLocalOverrideSingle(fallback)
    }

    return applyLocalOverrideSingle(result.data as Song)
  } catch {
    return applyLocalOverrideSingle(DEFAULT_CHURCH_SONGS.find((s) => s.id === id) || null)
  }
}

export async function createSong(
  songData: Omit<Song, "id" | "created_at" | "updated_at">
): Promise<{ success: boolean; data?: Song; error?: string }> {
  try {
    const supabase = createClient()
    const { data, error } = await supabase
      .from("songs")
      .insert([songData])
      .select()
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    invalidateCache("songs:")
    invalidateCache("analytics:")
    return { success: true, data: data as Song }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create song",
    }
  }
}

export async function updateSong(
  id: string,
  updates: Partial<Song>
): Promise<{ success: boolean; error?: string }> {
  // Always persist locally so edits work even before Supabase tables are created
  saveLocalSongOverride(id, updates)
  invalidateCache("songs:")
  invalidateCache("setlists:")
  invalidateCache("analytics:")

  if (!isSupabaseConfigured()) {
    return { success: true }
  }

  try {
    const supabase = createClient()
    const { error } = await supabase
      .from("songs")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      // Gracefully fall back to local persistence if schema/table isn't provisioned yet
      console.warn("Supabase updateSong fallback (saved locally):", error.message)
      return { success: true }
    }

    return { success: true }
  } catch {
    return { success: true }
  }
}

export async function deleteSong(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()
    const { error } = await supabase.from("songs").delete().eq("id", id)

    if (error) {
      return { success: false, error: error.message }
    }

    invalidateCache("songs:")
    invalidateCache("analytics:")
    return { success: true }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete song",
    }
  }
}

export async function updateSongStructure(
  songId: string,
  structure: SongSection[]
): Promise<{ success: boolean; error?: string }> {
  return updateSong(songId, { default_structure: structure })
}

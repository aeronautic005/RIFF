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

const LOCAL_SONG_OVERRIDES_KEY = "worshipflow_song_overrides_v1"
const LOCAL_CREATED_SONGS_KEY = "worshipflow_created_songs_v1"
const LOCAL_DELETED_SONGS_KEY = "worshipflow_deleted_songs_v1"

function getLocalCreatedSongs(): Song[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(LOCAL_CREATED_SONGS_KEY)
    return raw ? (JSON.parse(raw) as Song[]) : []
  } catch {
    return []
  }
}

function saveLocalCreatedSong(song: Song) {
  if (typeof window === "undefined") return
  try {
    const existing = getLocalCreatedSongs().filter((s) => s.id !== song.id)
    localStorage.setItem(LOCAL_CREATED_SONGS_KEY, JSON.stringify([song, ...existing]))
  } catch {}
}

function getLocalDeletedSongIds(): string[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(LOCAL_DELETED_SONGS_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

function markLocalSongDeleted(id: string) {
  if (typeof window === "undefined") return
  try {
    const created = getLocalCreatedSongs().filter((s) => s.id !== id)
    localStorage.setItem(LOCAL_CREATED_SONGS_KEY, JSON.stringify(created))
    const deleted = Array.from(new Set([...getLocalDeletedSongIds(), id]))
    localStorage.setItem(LOCAL_DELETED_SONGS_KEY, JSON.stringify(deleted))
  } catch {}
}

function mergeSongsWithLocal(baseSongs: Song[]): Song[] {
  const deletedSet = new Set(getLocalDeletedSongIds())
  const localCreated = getLocalCreatedSongs()
  const baseIds = new Set(baseSongs.map((s) => s.id))
  const combined = [
    ...localCreated.filter((s) => !baseIds.has(s.id)),
    ...baseSongs,
  ].filter((s) => !deletedSet.has(s.id))
  return applyLocalOverrides(combined).sort((a, b) => a.title.localeCompare(b.title))
}

async function fetchAllSongsRaw(): Promise<Song[]> {
  if (!isSupabaseConfigured()) {
    return mergeSongsWithLocal(DEFAULT_CHURCH_SONGS)
  }

  return cachedFetch("songs:all", async () => {
    const fallback = mergeSongsWithLocal(DEFAULT_CHURCH_SONGS)
    try {
      const supabase = createClient()
      const result = await withTimeout(
        Promise.resolve(supabase.from("songs").select("*").order("title", { ascending: true })),
        { data: null, error: new Error("timeout") } as any,
        1000
      )

      if (result.error || !result.data || result.data.length === 0) {
        return fallback
      }

      return mergeSongsWithLocal(result.data as Song[])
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
  const localSong: Song = {
    ...songData,
    id: `song-${Date.now()}`,
    created_at: new Date().toISOString(),
  }

  if (!isSupabaseConfigured()) {
    saveLocalCreatedSong(localSong)
    invalidateCache("songs:")
    invalidateCache("analytics:")
    return { success: true, data: localSong }
  }

  try {
    const supabase = createClient()
    const result = await withTimeout(
      Promise.resolve(supabase.from("songs").insert([songData]).select().single()),
      { data: null, error: new Error("timeout") } as any,
      2500
    )

    if (result.error || !result.data) {
      saveLocalCreatedSong(localSong)
      invalidateCache("songs:")
      invalidateCache("analytics:")
      return { success: true, data: localSong }
    }

    invalidateCache("songs:")
    invalidateCache("analytics:")
    return { success: true, data: result.data as Song }
  } catch {
    saveLocalCreatedSong(localSong)
    invalidateCache("songs:")
    invalidateCache("analytics:")
    return { success: true, data: localSong }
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
  // Always remove locally so delete works seamlessly offline / before Supabase provisioning
  markLocalSongDeleted(id)
  invalidateCache("songs:")
  invalidateCache("analytics:")

  if (!isSupabaseConfigured()) {
    return { success: true }
  }

  try {
    const supabase = createClient()
    await withTimeout(
      Promise.resolve(supabase.from("songs").delete().eq("id", id)),
      { error: null } as any,
      2200
    )
    return { success: true }
  } catch {
    return { success: true }
  }
}

export async function updateSongStructure(
  songId: string,
  structure: SongSection[]
): Promise<{ success: boolean; error?: string }> {
  return updateSong(songId, { default_structure: structure })
}

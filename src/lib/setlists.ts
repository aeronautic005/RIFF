import { createClient, isSupabaseConfigured } from "@/lib/supabase/client"
import { cachedFetch, invalidateCache, withTimeout } from "@/lib/cache"
import type { Setlist, SetlistSong, SetlistStatus, SongCategory, SongSection } from "@/types/database"
import { notifySetlistPublished } from "./notifications"
import { getLocalSongOverrides } from "./songs"

export interface FullSetlist extends Setlist {
  song_leader_name?: string
  backup_singer_name?: string
  drummer_name?: string
  songs?: (SetlistSong & {
    title: string
    artist: string
    original_key: string
    bpm?: number | null
    default_structure?: SongSection[] | null
  })[]
}

// Sample setlists initialized directly from the user's church rotation sheet
export const DEFAULT_CHURCH_SETLISTS: FullSetlist[] = [
  {
    id: "sl-nov15",
    service_date: "2026-11-15",
    song_leader_id: "france-id",
    song_leader_name: "France",
    backup_singer_id: "andrei-id",
    backup_singer_name: "Andrei",
    drummer_id: "aeron-id",
    drummer_name: "Aeron",
    status: "published",
    published_at: "2026-11-10T08:00:00Z",
    notes: "Communion service this Sunday afternoon. Smooth transition between Thank God I'm Free and Jesus Be The Center.",
    songs: [
      {
        id: "ss-1",
        setlist_id: "sl-nov15",
        song_id: "s1",
        title: "Thank God I'm Free",
        artist: "The Nelons",
        original_key: "G",
        assigned_key: "G",
        order_position: 1,
        category: "joyful",
        bpm: 128,
        reference_url: "https://www.youtube.com",
        custom_structure: [
          { id: "cs-1", type: "intro", name: "Intro", bars: 4, repeats: 1, notes: "Drums start high tempo" },
          { id: "cs-2", type: "verse", name: "Verse 1", bars: 8, repeats: 1 },
          { id: "cs-3", type: "chorus", name: "Chorus", bars: 8, repeats: 1 },
          { id: "cs-4", type: "verse", name: "Verse 2", bars: 8, repeats: 1 },
          { id: "cs-5", type: "chorus", name: "Chorus", bars: 8, repeats: 2, notes: "Full power" },
          { id: "cs-6", type: "outro", name: "Outro", bars: 4, repeats: 1, notes: "Hit on 1 and hold" },
        ],
      },
      {
        id: "ss-2",
        setlist_id: "sl-nov15",
        song_id: "s6",
        title: "Jesus Be The Center",
        artist: "Israel Houghton",
        original_key: "D",
        assigned_key: "D",
        order_position: 2,
        category: "worship",
        bpm: 68,
        reference_url: "https://www.youtube.com",
        custom_structure: [
          { id: "cs-7", type: "intro", name: "Intro", bars: 4, repeats: 1, notes: "Keys pad only" },
          { id: "cs-8", type: "verse", name: "Verse 1", bars: 8, repeats: 1 },
          { id: "cs-9", type: "chorus", name: "Chorus", bars: 8, repeats: 1 },
          { id: "cs-10", type: "verse", name: "Verse 2", bars: 8, repeats: 1 },
          { id: "cs-11", type: "chorus", name: "Chorus", bars: 8, repeats: 1 },
          { id: "cs-12", type: "bridge", name: "Bridge", bars: 8, repeats: 2, notes: "Drums drop out, voices only" },
          { id: "cs-13", type: "chorus", name: "Chorus", bars: 8, repeats: 1, notes: "Full band enters" },
          { id: "cs-14", type: "tag", name: "Tag", bars: 4, repeats: 2, notes: "Soft fade" },
        ],
      },
      {
        id: "ss-3",
        setlist_id: "sl-nov15",
        song_id: "s7",
        title: "Shout To The Lord",
        artist: "Hillsong Worship",
        original_key: "A",
        assigned_key: "A",
        order_position: 3,
        category: "worship",
        bpm: 76,
        reference_url: "https://www.youtube.com",
      },
    ],
  },
  {
    id: "sl-nov22",
    service_date: "2026-11-22",
    song_leader_id: "maegan-id",
    song_leader_name: "Maegan",
    backup_singer_id: "deanne-id",
    backup_singer_name: "Deanne",
    drummer_id: "kyle-id",
    drummer_name: "Kyle",
    status: "published",
    published_at: "2026-11-12T08:00:00Z",
    notes: "Practice bridge build in Praise and Holy Forever.",
    songs: [
      {
        id: "ss-4",
        setlist_id: "sl-nov22",
        song_id: "s4",
        title: "Awit ng Pagsamba",
        artist: "Rommel Guevara",
        original_key: "E",
        assigned_key: "E",
        order_position: 1,
        category: "joyful",
        bpm: 120,
      },
      {
        id: "ss-5",
        setlist_id: "sl-nov22",
        song_id: "s10",
        title: "Heart of Worship",
        artist: "Matt Redman",
        original_key: "D",
        assigned_key: "D",
        order_position: 2,
        category: "worship",
        bpm: 70,
      },
      {
        id: "ss-6",
        setlist_id: "sl-nov22",
        song_id: "s5",
        title: "Holy Forever",
        artist: "Chris Tomlin",
        original_key: "Ab",
        assigned_key: "G",
        order_position: 3,
        category: "worship",
        bpm: 72,
      },
    ],
  },
]

const LOCAL_SETLISTS_KEY = "worshipflow_local_setlists_v1"
const LOCAL_UPDATED_SETLISTS_KEY = "worshipflow_updated_setlists_v1"
const LOCAL_DELETED_SETLISTS_KEY = "worshipflow_deleted_setlists_v1"

function getLocalCreatedSetlists(): FullSetlist[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(LOCAL_SETLISTS_KEY)
    return raw ? (JSON.parse(raw) as FullSetlist[]) : []
  } catch {
    return []
  }
}

function saveLocalCreatedSetlist(setlist: FullSetlist) {
  if (typeof window === "undefined") return
  try {
    const existing = getLocalCreatedSetlists()
    const updated = [setlist, ...existing.filter((s) => s.id !== setlist.id)]
    localStorage.setItem(LOCAL_SETLISTS_KEY, JSON.stringify(updated))
  } catch {}
}

function getLocalUpdatedSetlists(): Record<string, FullSetlist> {
  if (typeof window === "undefined") return {}
  try {
    const raw = localStorage.getItem(LOCAL_UPDATED_SETLISTS_KEY)
    return raw ? (JSON.parse(raw) as Record<string, FullSetlist>) : {}
  } catch {
    return {}
  }
}

function saveLocalUpdatedSetlist(setlist: FullSetlist) {
  if (typeof window === "undefined") return
  try {
    // If it was locally created, update it directly there too
    const created = getLocalCreatedSetlists()
    if (created.some((s) => s.id === setlist.id)) {
      const updatedCreated = created.map((s) => (s.id === setlist.id ? setlist : s))
      localStorage.setItem(LOCAL_SETLISTS_KEY, JSON.stringify(updatedCreated))
    }
    const existing = getLocalUpdatedSetlists()
    existing[setlist.id] = setlist
    localStorage.setItem(LOCAL_UPDATED_SETLISTS_KEY, JSON.stringify(existing))
  } catch {}
}

function getLocalDeletedSetlistIds(): string[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(LOCAL_DELETED_SETLISTS_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

function markLocalSetlistDeleted(setlistId: string) {
  if (typeof window === "undefined") return
  try {
    const created = getLocalCreatedSetlists().filter((s) => s.id !== setlistId)
    localStorage.setItem(LOCAL_SETLISTS_KEY, JSON.stringify(created))
    const deleted = Array.from(new Set([...getLocalDeletedSetlistIds(), setlistId]))
    localStorage.setItem(LOCAL_DELETED_SETLISTS_KEY, JSON.stringify(deleted))
  } catch {}
}

function mergeSetlistsWithLocal(baseSetlists: FullSetlist[]): FullSetlist[] {
  const overrides = getLocalSongOverrides()
  const updatedMap = getLocalUpdatedSetlists()
  const deletedSet = new Set(getLocalDeletedSetlistIds())
  const localCreated = getLocalCreatedSetlists()
  const baseIds = new Set(baseSetlists.map((s) => s.id))

  const combined = [
    ...localCreated.filter((s) => !baseIds.has(s.id)),
    ...baseSetlists,
  ]
    .filter((s) => !deletedSet.has(s.id))
    .map((s) => updatedMap[s.id] || s)

  return combined
    .map((setlist) => ({
      ...setlist,
      songs: (setlist.songs || []).map((ss) => {
        const localSong = overrides[ss.song_id]
        return {
          ...ss,
          default_structure: localSong?.default_structure || ss.default_structure,
        }
      }),
    }))
    .sort((a, b) => b.service_date.localeCompare(a.service_date))
}

function getEnrichedDefaultSetlists(): FullSetlist[] {
  return mergeSetlistsWithLocal(DEFAULT_CHURCH_SETLISTS)
}

export async function getSetlists(): Promise<FullSetlist[]> {
  if (!isSupabaseConfigured()) {
    return getEnrichedDefaultSetlists()
  }
  return cachedFetch("setlists:all", async () => {
    const fallback = getEnrichedDefaultSetlists()
    try {
      const supabase = createClient()
      const result = await withTimeout(
        Promise.resolve(
          supabase
            .from("setlists")
            .select(`
              *,
              song_leader:profiles!setlists_song_leader_id_fkey(name),
              backup_singer:profiles!setlists_backup_singer_id_fkey(name),
              drummer:profiles!setlists_drummer_id_fkey(name),
              setlist_songs(
                *,
                song:songs(title, artist, original_key, bpm, default_structure)
              )
            `)
            .order("service_date", { ascending: false })
        ),
        { data: null, error: new Error("timeout") } as any,
        2200
      )

      if (result.error || !result.data || result.data.length === 0) {
        return fallback
      }

      const mapped: FullSetlist[] = result.data.map((item: any) => ({
        ...item,
        song_leader_name: item.song_leader?.name || "Leader",
        backup_singer_name: item.backup_singer?.name || null,
        drummer_name: item.drummer?.name || null,
        songs: (item.setlist_songs || []).map((ss: any) => ({
          ...ss,
          title: ss.song?.title || "Song",
          artist: ss.song?.artist || "",
          original_key: ss.song?.original_key || ss.assigned_key,
          bpm: ss.song?.bpm,
          default_structure: ss.song?.default_structure,
          custom_structure: ss.custom_structure || ss.song?.default_structure,
        })),
      }))
      return mergeSetlistsWithLocal(mapped)
    } catch {
      return fallback
    }
  })
}

export async function getSetlistById(id: string): Promise<FullSetlist | null> {
  const all = await getSetlists()
  return all.find((s) => s.id === id) || null
}

export async function updateSetlistStatus(
  setlistId: string,
  status: SetlistStatus
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()
    const isPublishing = status === "published"

    const { error } = await supabase
      .from("setlists")
      .update({
        status,
        published_at: isPublishing ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", setlistId)

    if (error) {
      return { success: false, error: error.message }
    }

    invalidateCache("setlists:")
    if (isPublishing) {
      const setlist = await getSetlistById(setlistId)
      if (setlist) {
        await notifySetlistPublished({
          service_date: setlist.service_date,
          song_leader_name: setlist.song_leader_name,
          song_count: setlist.songs?.length || 0,
        })
      }
    }

    return { success: true }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update setlist status",
    }
  }
}

export async function duplicateSetlist(
  sourceSetlistId: string,
  newServiceDate: string
): Promise<{ success: boolean; data?: Setlist; error?: string }> {
  try {
    const source = await getSetlistById(sourceSetlistId)
    if (!source) return { success: false, error: "Source setlist not found" }

    const created = await createSetlist({
      service_date: newServiceDate,
      song_leader_id: source.song_leader_id,
      backup_singer_id: source.backup_singer_id,
      drummer_id: source.drummer_id,
      status: "draft",
      notes: source.notes ? `Cloned from ${source.service_date}: ${source.notes}` : null,
      songs: (source.songs || []).map((s) => ({
        song_id: s.song_id,
        order_position: s.order_position,
        assigned_key: s.assigned_key,
        reference_url: s.reference_url,
        category: s.category,
      })),
    })

    return created
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to duplicate setlist",
    }
  }
}

export async function createSetlist(
  setlistData: {
    service_date: string
    song_leader_id: string
    backup_singer_id?: string | null
    backup_singer_name?: string | null
    drummer_id?: string | null
    status: SetlistStatus
    notes?: string | null
    songs: {
      song_id: string
      title?: string
      artist?: string
      original_key?: string
      order_position: number
      assigned_key: string
      reference_url?: string | null
      category: SongCategory
      custom_structure?: SongSection[] | null
    }[]
  }
): Promise<{ success: boolean; data?: any; error?: string }> {
  const localSetlistId = `sl-${Date.now()}`
  const localSetlist: FullSetlist = {
    id: localSetlistId,
    service_date: setlistData.service_date,
    song_leader_id: setlistData.song_leader_id,
    song_leader_name: setlistData.song_leader_id.replace(/-id$/, "").replace(/^./, (c) => c.toUpperCase()),
    backup_singer_id: setlistData.backup_singer_id || null,
    backup_singer_name: setlistData.backup_singer_name || setlistData.backup_singer_id || undefined,
    drummer_id: setlistData.drummer_id || null,
    drummer_name: setlistData.drummer_id
      ? setlistData.drummer_id.replace(/-id$/, "").replace(/^./, (c) => c.toUpperCase())
      : undefined,
    status: setlistData.status,
    published_at: setlistData.status === "published" ? new Date().toISOString() : null,
    notes: setlistData.notes || null,
    songs: (setlistData.songs || []).map((s, idx) => ({
      id: `ss-${Date.now()}-${idx}`,
      setlist_id: localSetlistId,
      song_id: s.song_id,
      title: s.title || "Song",
      artist: s.artist || "",
      original_key: s.original_key || s.assigned_key,
      assigned_key: s.assigned_key,
      order_position: s.order_position,
      category: s.category,
      reference_url: s.reference_url || null,
      custom_structure: s.custom_structure || null,
    })),
  }

  if (!isSupabaseConfigured()) {
    saveLocalCreatedSetlist(localSetlist)
    invalidateCache("setlists:")
    return { success: true, data: localSetlist }
  }

  try {
    const supabase = createClient()
    const { data: setlist, error: setlistErr } = await supabase
      .from("setlists")
      .insert({
        service_date: setlistData.service_date,
        song_leader_id: setlistData.song_leader_id,
        backup_singer_id: setlistData.backup_singer_id,
        drummer_id: setlistData.drummer_id,
        status: setlistData.status,
        notes: setlistData.notes,
        published_at: setlistData.status === "published" ? new Date().toISOString() : null,
      })
      .select()
      .single()

    if (setlistErr) {
      saveLocalCreatedSetlist(localSetlist)
      return { success: true, data: localSetlist }
    }

    // Insert songs
    if (setlistData.songs && setlistData.songs.length > 0) {
      const songsToInsert = setlistData.songs.map((s) => ({
        setlist_id: setlist.id,
        song_id: s.song_id,
        order_position: s.order_position,
        assigned_key: s.assigned_key,
        reference_url: s.reference_url,
        category: s.category,
        custom_structure: s.custom_structure || null,
      }))

      const { error: songsErr } = await supabase.from("setlist_songs").insert(songsToInsert)
      if (songsErr) {
        saveLocalCreatedSetlist(localSetlist)
        return { success: true, data: localSetlist }
      }
    }

    invalidateCache("setlists:")
    return { success: true, data: setlist }
  } catch {
    saveLocalCreatedSetlist(localSetlist)
    invalidateCache("setlists:")
    return { success: true, data: localSetlist }
  }
}

export async function updateSetlistSongStructure(
  setlistSongId: string,
  customStructure: SongSection[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()
    const { error } = await supabase
      .from("setlist_songs")
      .update({
        custom_structure: customStructure,
      })
      .eq("id", setlistSongId)

    if (error) {
      return { success: false, error: error.message }
    }
    invalidateCache("setlists:")
    return { success: true }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update arrangement structure",
    }
  }
}

export async function updateSetlist(
  setlistId: string,
  setlistData: {
    service_date: string
    song_leader_id: string
    backup_singer_id?: string | null
    backup_singer_name?: string | null
    drummer_id?: string | null
    status: SetlistStatus
    notes?: string | null
    songs: {
      song_id: string
      title?: string
      artist?: string
      original_key?: string
      order_position: number
      assigned_key: string
      reference_url?: string | null
      category: SongCategory
      custom_structure?: SongSection[] | null
    }[]
  }
): Promise<{ success: boolean; data?: FullSetlist; error?: string }> {
  const updatedLocal: FullSetlist = {
    id: setlistId,
    service_date: setlistData.service_date,
    song_leader_id: setlistData.song_leader_id,
    song_leader_name: setlistData.song_leader_id
      .replace(/-id$/, "")
      .replace(/^./, (c) => c.toUpperCase()),
    backup_singer_id: setlistData.backup_singer_id || null,
    backup_singer_name:
      setlistData.backup_singer_name || setlistData.backup_singer_id || undefined,
    drummer_id: setlistData.drummer_id || null,
    drummer_name: setlistData.drummer_id
      ? setlistData.drummer_id.replace(/-id$/, "").replace(/^./, (c) => c.toUpperCase())
      : undefined,
    status: setlistData.status,
    published_at:
      setlistData.status === "published" ? new Date().toISOString() : null,
    notes: setlistData.notes || null,
    songs: (setlistData.songs || []).map((s, idx) => ({
      id: `ss-${setlistId}-${idx}`,
      setlist_id: setlistId,
      song_id: s.song_id,
      title: s.title || "Song",
      artist: s.artist || "",
      original_key: s.original_key || s.assigned_key,
      assigned_key: s.assigned_key,
      order_position: s.order_position,
      category: s.category,
      reference_url: s.reference_url || null,
      custom_structure: s.custom_structure || null,
    })),
  }

  saveLocalUpdatedSetlist(updatedLocal)
  invalidateCache("setlists:")

  if (!isSupabaseConfigured()) {
    return { success: true, data: updatedLocal }
  }

  try {
    const supabase = createClient()
    await withTimeout(
      Promise.resolve(
        supabase
          .from("setlists")
          .update({
            service_date: setlistData.service_date,
            song_leader_id: setlistData.song_leader_id,
            backup_singer_id: setlistData.backup_singer_id,
            drummer_id: setlistData.drummer_id,
            status: setlistData.status,
            notes: setlistData.notes,
            published_at:
              setlistData.status === "published" ? new Date().toISOString() : null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", setlistId)
      ),
      { error: null } as any,
      2200
    )

    // Replace setlist_songs in Supabase if table is provisioned
    await withTimeout(
      Promise.resolve(supabase.from("setlist_songs").delete().eq("setlist_id", setlistId)),
      { error: null } as any,
      2000
    )
    if (setlistData.songs.length > 0) {
      await withTimeout(
        Promise.resolve(
          supabase.from("setlist_songs").insert(
            setlistData.songs.map((s) => ({
              setlist_id: setlistId,
              song_id: s.song_id,
              order_position: s.order_position,
              assigned_key: s.assigned_key,
              reference_url: s.reference_url,
              category: s.category,
              custom_structure: s.custom_structure || null,
            }))
          )
        ),
        { error: null } as any,
        2000
      )
    }

    return { success: true, data: updatedLocal }
  } catch {
    return { success: true, data: updatedLocal }
  }
}

export async function deleteSetlist(
  setlistId: string
): Promise<{ success: boolean; error?: string }> {
  markLocalSetlistDeleted(setlistId)
  invalidateCache("setlists:")
  invalidateCache("practice:")

  if (!isSupabaseConfigured()) {
    return { success: true }
  }

  try {
    const supabase = createClient()
    await withTimeout(
      Promise.resolve(supabase.from("setlist_songs").delete().eq("setlist_id", setlistId)),
      { error: null } as any,
      2000
    )
    await withTimeout(
      Promise.resolve(supabase.from("setlists").delete().eq("id", setlistId)),
      { error: null } as any,
      2000
    )
    return { success: true }
  } catch {
    return { success: true }
  }
}

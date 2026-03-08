"use client"

/**
 * useFeteData — Single Source of Truth for the FeteOS dashboard.
 *
 * Fetches event, guests, and seating tables for a given event slug.
 * Subscribes to Supabase Realtime on the `guests` AND `seating_tables`
 * tables and auto-invalidates the TanStack Query cache on any
 * INSERT / UPDATE / DELETE, propagating changes to every consumer
 * across all tabs instantly.
 */

import { useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"

// ─── Shared types ─────────────────────────────────────────────────────────────

export type FeteGuest = {
  id: string
  party_id: string
  is_primary: boolean
  is_vip: boolean
  party_name?: string | null
  full_name: string
  relation: string | null
  rsvp_status: "Attending" | "Pending" | "Declined"
  meal_choice: string | null
  dietary_tags: string[] | null
  hotel: string | null
  shuttle: string | null
  notes: string | null
  phone: string | null
  email: string | null
  rsvp_at: string | null
  is_child: boolean
  age_group: "infant" | "child" | null
  side: "bride" | "groom" | "mutual" | null
  party_label: string | null
  table_id: string | null
  event_id: string
  created_at?: string
}

export type FeteTable = {
  id: string
  table_name: string
  capacity: number
  type: "round" | "rectangular"
  notes: string | null
  event_id: string
}

export type FeteEvent = {
  id: string
  title: string
  date: string | null
  location: string | null
  venue: string | null
  max_guests: number | null
  slug: string
}

export type FeteData = {
  event: FeteEvent | null
  guests: FeteGuest[]
  tables: FeteTable[]
}

// ─── Query key factory ────────────────────────────────────────────────────────

export const feteKeys = {
  all: (slug: string) => ["feteData", slug] as const,
}

// ─── Fetch function ───────────────────────────────────────────────────────────

async function fetchFeteData(slug: string): Promise<FeteData> {
  const supabase = createClient()

  const { data: event } = await supabase
    .from("events")
    .select("id, title, date, location, venue, max_guests, slug")
    .eq("slug", slug)
    .single()

  if (!event) return { event: null, guests: [], tables: [] }

  const [{ data: rawGuests }, { data: tables }] = await Promise.all([
    supabase
      .from("guests")
          .select("id,party_id,is_primary,is_vip,party_name,full_name,relation,rsvp_status,meal_choice,dietary_tags,hotel,shuttle,notes,phone,email,rsvp_at,is_child,age_group,side,party_label,table_id,event_id,created_at")
        .eq("event_id", event.id)
        .order("full_name", { ascending: true }),
    supabase
      .from("seating_tables")
      .select("id,table_name,capacity,type,notes,event_id")
      .eq("event_id", event.id)
      .order("created_at"),
  ])

  // Group rows by party, sort parties A-Z by their primary guest's full_name,
  // and ensure the primary member always leads within each party group.
  const guests = (() => {
    const rows = (rawGuests ?? []) as FeteGuest[]

    const partyMap = new Map<string, FeteGuest[]>()
    for (const g of rows) {
      if (!partyMap.has(g.party_id)) partyMap.set(g.party_id, [])
      partyMap.get(g.party_id)!.push(g)
    }

    // Within each party: primary first, then dependents in their DB order
    for (const members of partyMap.values()) {
      members.sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0))
    }

    // 2-tier sort: 1) RSVP status (Attending → Pending → Declined), 2) A-Z by name
    const statusWeight = (s: string) =>
      s === "Attending" ? 1 : s === "Pending" ? 2 : 3

    const sortedParties = [...partyMap.values()].sort((a, b) => {
      const primA = a.find(g => g.is_primary) ?? a[0]
      const primB = b.find(g => g.is_primary) ?? b[0]
      const wDiff = statusWeight(primA.rsvp_status) - statusWeight(primB.rsvp_status)
      if (wDiff !== 0) return wDiff
      return primA.full_name.toLowerCase().localeCompare(primB.full_name.toLowerCase())
    })

    return sortedParties.flat()
  })()

  return {
    event:  event as FeteEvent,
    guests: guests as FeteGuest[],
    tables: (tables ?? []) as FeteTable[],
  }
}

// ─── The hook ─────────────────────────────────────────────────────────────────

export function useFeteData(slug: string) {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: feteKeys.all(slug),
    queryFn:  () => fetchFeteData(slug),
    enabled:  !!slug,
  })

  // ── Supabase Realtime subscriptions ───────────────────────────────────────
  useEffect(() => {
    if (!slug || !query.data?.event?.id) return

    const eventId = query.data.event.id
    const supabase = createClient()

    // Handler that invalidates the full SSOT cache
    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: feteKeys.all(slug) })
    }

    // guests subscription
    const guestChannel = supabase
      .channel(`fete-guests-${eventId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "guests",
          filter: `event_id=eq.${eventId}`,
        },
        invalidate
      )
      .subscribe()

    // seating_tables subscription
    const tablesChannel = supabase
      .channel(`fete-tables-${eventId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "seating_tables",
          filter: `event_id=eq.${eventId}`,
        },
        invalidate
      )
      .subscribe()

    return () => {
      supabase.removeChannel(guestChannel)
      supabase.removeChannel(tablesChannel)
    }
  }, [slug, query.data?.event?.id, queryClient])

  return query
}

// ─── Derived helpers (used by multiple tabs) ─────────────────────────────────

export function deriveOverviewStats(data: FeteData) {
  const { event, guests } = data

  const attending = guests.filter(g => g.rsvp_status === "Attending").length
  const pending   = guests.filter(g => g.rsvp_status === "Pending").length
  const declined  = guests.filter(g => g.rsvp_status === "Declined").length

  // Count attending guests that have any meal selection
  const attendingGuests = guests.filter(g => g.rsvp_status === "Attending")
  const mealSelected    = attendingGuests.filter(g => !!g.meal_choice).length

  // Build a dynamic breakdown map: { "Filet Mignon": 3, "Salmon": 4, … }
  const mealCounts: Record<string, number> = {}
  for (const g of attendingGuests) {
    if (g.meal_choice) {
      mealCounts[g.meal_choice] = (mealCounts[g.meal_choice] ?? 0) + 1
    }
  }

  // Still expose legacy counts for any other consumers
  const beef   = attendingGuests.filter(g => g.meal_choice?.toLowerCase().includes("beef") || g.meal_choice?.toLowerCase().includes("filet") || g.meal_choice?.toLowerCase().includes("steak")).length
  const salmon = attendingGuests.filter(g => g.meal_choice?.toLowerCase().includes("salmon") || g.meal_choice?.toLowerCase().includes("fish")).length
  const vegan  = attendingGuests.filter(g => g.meal_choice?.toLowerCase().includes("vegan")).length

  const seatedAttending = guests.filter(g => g.rsvp_status === "Attending" && !!g.table_id).length
  const unseatedCount   = attending - seatedAttending

  const eventDate = event?.date ? new Date(event.date) : null
  const today     = new Date()
  const daysLeft  = eventDate
    ? Math.max(0, Math.ceil((eventDate.getTime() - today.getTime()) / 86_400_000))
    : 0

  const fmtDate = eventDate
    ? eventDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "—"

  return {
    total:         guests.length,
    attending,
    pending,
    declined,
    beef,
    salmon,
    vegan,
    mealSelected,
    mealCounts,
    maxGuests:     event?.max_guests ?? 150,
    eventTitle:    event?.title ?? "",
    eventDate:     fmtDate,
    eventVenue:    event?.venue ?? event?.location ?? "Venue",
    daysLeft,
    seatedAttending,
    unseatedCount,
  }
}

// ─── Hotel derived stats (used by Hotels tab) ─────────────────────────────────

export function deriveHotelStats(guests: FeteGuest[]) {
  const attending = guests.filter(g => g.rsvp_status === "Attending")
  const ritz  = attending.filter(g => g.hotel === "Ritz-Carlton").length
  const marr  = attending.filter(g => g.hotel === "Marriott").length
  const other = attending.filter(g => g.hotel && g.hotel !== "Ritz-Carlton" && g.hotel !== "Marriott").length
  const none  = attending.filter(g => !g.hotel).length
  return { ritz, marr, other, none, total: ritz + marr + other }
}

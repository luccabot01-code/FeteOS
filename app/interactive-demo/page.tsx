"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { motion, AnimatePresence, Variants } from "framer-motion"
import { ThemeToggle } from "@/components/theme-toggle"
import {
  Users,
  MapPin,
  LayoutGrid,
  ArrowLeft,
  Building2,
  TableProperties,
  LayoutDashboard,
  TrendingUp,
  X,
  Music2,
  Download,
  ChevronDown,
  Copy,
  Check,
  Bus,
  Search,
  AlertCircle,
  BedDouble,
  UserPlus,
  ChefHat,
  ArrowRight,
  Armchair,
  SlidersHorizontal,
  Zap,
  Clock,
  ShieldCheck,
} from "lucide-react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as RechartTooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts"

// ─── Types ──────────────────────────────────────────────────────────────────

type TabKey = "overview" | "songs" | "seating" | "guests" | "hotels" | "shuttles" | "analytics"

type AgeGroup = "0-3 yrs" | "3-12 yrs"

type AccompanyingGuest = {
  name: string
  role: string
  isChild: boolean
  childAge?: AgeGroup
}

type SGuest = {
  id: string
  name: string
  accompanying?: AccompanyingGuest[]
}

type STable = { id: string; label: string; capacity: number; guests: SGuest[] }

type AccompanyingMember = {
  name: string
  relation: string
  age: "Adult" | "3-12 yrs" | "0-3 yrs"
  meal: string
  allergy: string | null
}

type MockGuest = {
  id: number
  name: string
  initials: string
  group: string
  status: "Attending" | "Pending" | "Declined"
  meal: string
  allergy: string | null
  hotel: string
  shuttle: string
  color: string
  accompanying: AccompanyingMember[]
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function groupHeadcount(g: SGuest): number {
  return 1 + (g.accompanying?.length ?? 0)
}
function groupAdults(g: SGuest): number {
  return 1 + (g.accompanying ?? []).filter((a) => !a.isChild).length
}
function groupChildren(g: SGuest): number {
  return (g.accompanying ?? []).filter((a) => a.isChild).length
}
function tableHeadcount(guests: SGuest[]): number {
  return guests.reduce((sum, g) => sum + groupHeadcount(g), 0)
}

// ─── Nav Items ──────────────────────────────────────────────────────────────

const NAV_ITEMS: { icon: React.ElementType; label: string; tab: TabKey }[] = [
  { icon: LayoutDashboard, label: "Overview",   tab: "overview"  },
  { icon: Users,           label: "Guests",     tab: "guests"    },
  { icon: TableProperties, label: "Seating",    tab: "seating"   },
  { icon: Building2,       label: "Hotels",     tab: "hotels"    },
  { icon: MapPin,          label: "Shuttles",   tab: "shuttles"  },
  { icon: Music2,          label: "Songs",      tab: "songs"     },
  { icon: TrendingUp,      label: "Analytics",  tab: "analytics" },
]

// ─── Metrics ────────────────────────────────────────────────────────────────

const METRICS = [
  { label: "RSVP Status",       value: "143/150", sub: "Confirmed",          trend: "Deadline in 3 days", trendColor: "text-emerald-500",        badge: null, breakdown: "131 Adults · 12 Children" },
  { label: "Meal Selections",   value: "143",     sub: "Total Meals Locked", trend: "Ready for Kitchen",  trendColor: "text-emerald-500",        badge: null, breakdown: "65 Beef · 48 Salmon · 18 Vegan · 12 Kids" },
  { label: "Seating Plan",      value: "134/143", sub: "Seated",             trend: null,                 trendColor: null,                      badge: { label: "9 Guests Unseated", color: "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400" }, breakdown: null },
  { label: "Hotel Blocks",      value: "57/70",   sub: "Rooms Booked",       trend: "2 Hotels",           trendColor: "text-muted-foreground/60", badge: null, breakdown: "Ritz-Carlton & Marriott" },
  { label: "Shuttle Transport", value: "54",      sub: "Passengers",         trend: "2 Routes Planned",   trendColor: "text-blue-500",           badge: null, breakdown: null },
  { label: "Pending RSVPs",     value: "6",       sub: "Awaiting Response",  trend: "1 Declined",         trendColor: "text-rose-500",           badge: null, breakdown: "Follow up required" },
]

// ─── Tab: Overview ──────────────────────────────────────────────────────────

const CRITICAL_ACTIONS: { iconBadge: React.ReactNode; title: string; description: string; urgency: string; action: string; tab: TabKey; badgeColor: string; dotColor: string }[] = [
  {
    iconBadge: <div className="flex items-center justify-center w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-500/10 text-amber-600 shrink-0"><Armchair size={16} /></div>,
      title: "9 Confirmed guests need table assignments",
      description: "Seating chart must be finalized for the venue in 3 days",
      urgency: "high",
      action: "Resolve in Seating",
      tab: "seating",
    badgeColor: "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400",
    dotColor: "bg-amber-400",
  },
    {
      iconBadge: <div className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-500/10 text-indigo-600 shrink-0"><Building2 size={16} /></div>,
      title: "Ritz-Carlton block is 90% full",
      description: "Only 5 rooms remaining — guests may need an alternative",
      urgency: "high",
      action: "Manage Inventory",
      tab: "hotels",
      badgeColor: "bg-indigo-500/10 border-indigo-500/30 text-indigo-600 dark:text-indigo-400",
      dotColor: "bg-indigo-400",
    },
    {
      iconBadge: <div className="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 shrink-0"><Bus size={16} /></div>,
      title: "Shuttle Route B is exceeding capacity",
        description: "22/20 passengers assigned — 2 guests over capacity",
      urgency: "medium",
      action: "View Route B",
      tab: "shuttles",
      badgeColor: "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400",
      dotColor: "bg-emerald-400",
    },
]

function TabOverview({ onNavigate }: { onNavigate: (tab: TabKey) => void }) {
  return (
    <motion.div key="overview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col gap-4 h-full">
      <div className="grid grid-cols-3 gap-2.5">
        {METRICS.map((m) => (
          <div key={m.label} className="rounded-xl border border-border bg-background/70 p-3 flex flex-col gap-0.5">
            <p className="text-[10px] text-muted-foreground/70 font-medium uppercase tracking-wider leading-none mb-1">{m.label}</p>
            <p className="text-lg font-extrabold tracking-tight leading-none">{m.value}</p>
            <p className="text-[10px] text-muted-foreground leading-none mt-0.5">{m.sub}</p>
            {m.badge && (
              <span className={`inline-flex items-center mt-1.5 text-[9px] font-semibold border rounded-full px-2 py-0.5 leading-none w-fit ${m.badge.color}`}>{m.badge.label}</span>
            )}
            {m.breakdown && (
              <span className="inline-block mt-1.5 text-[9px] font-medium text-muted-foreground/60 bg-muted/60 border border-border/50 rounded-full px-2 py-0.5 leading-none w-fit">{m.breakdown}</span>
            )}
            {m.trend && <span className={`text-[9px] font-medium mt-1 leading-none ${m.trendColor}`}>{m.trend}</span>}
          </div>
        ))}
      </div>

      {/* Critical Action Items */}
      <div className="rounded-xl border border-border bg-background/60 overflow-hidden flex-1">
        <div className="px-4 py-2.5 border-b border-border/60 flex items-center justify-between bg-muted/20">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-pulse" />
            <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/70">Critical Action Items</span>
          </div>
          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400">{CRITICAL_ACTIONS.length} urgent</span>
        </div>
        <div className="flex flex-col divide-y divide-border/40">
          {CRITICAL_ACTIONS.map((item, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28, delay: i * 0.07 }} className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-muted/30 transition-colors group">
                  {item.iconBadge}
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-semibold text-foreground/90 leading-snug">{item.title}</p>
                <p className="text-[10px] text-muted-foreground/60 mt-0.5 leading-snug">{item.description}</p>
              </div>
                <button
                  onClick={() => onNavigate(item.tab)}
                  className="shrink-0 inline-flex items-center gap-1 text-[9px] font-medium px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                {item.action}
                <ArrowRight className="h-2.5 w-2.5 shrink-0" />
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

// ─── Tab: Songs ─────────────────────────────────────────────────────────────

type SongStatus = "must-play" | "approved" | "do-not-play"
type SongMoment = "Cocktail Hour" | "Dinner" | "Peak Party" | "First Dance" | "Last Song"

const MOMENT_OPTIONS: SongMoment[] = ["Cocktail Hour", "Dinner", "Peak Party", "First Dance", "Last Song"]

const MOMENT_STYLES: Record<SongMoment, string> = {
  "Cocktail Hour": "bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-500/30",
  "Dinner":        "bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30",
  "Peak Party":    "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/30",
  "First Dance":   "bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30",
  "Last Song":     "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30",
}

const GUEST_REQUESTS: Record<string, string[]> = {
  "Dancing Queen":          ["Emma Chapman", "Sophie Martin", "Lucia Hernandez", "Yuki Tanaka", "Clara Fontaine", "Nora Jensen", "Freya Andersen", "Amy Chen"],
  "Can't Stop the Feeling": ["James Holt", "Marcus Tan", "Felix Gruber", "Tom Kowalski", "Ben Ortega", "Will Zhao"],
  "Uptown Funk":            ["Carlos Mendez", "Diego Reyes", "Oscar Hernandez", "Kai Nakamura", "Hugo Renard"],
  "September":              ["Robert Dalton", "Ethan Cole", "Matteo Rossi", "Noah Fischer"],
  "Sweet Caroline":         ["Zara Okafor", "Isabel Sousa", "Alina Kozlov"],
}

type SongEntry = {
  rank: number
  title: string
  artist: string
  requests: number
  genre: string
  status: SongStatus
  moments: SongMoment[]
}

function StatusPill({ status, onClick }: { status: SongStatus; onClick: () => void }) {
  const styles: Record<SongStatus, string> = {
    "must-play":    "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-bold",
    "approved":     "bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 font-semibold",
    "do-not-play":  "bg-red-500/15 border-red-500/40 text-red-600 dark:text-red-400 font-bold",
  }
  const labels: Record<SongStatus, string> = {
    "must-play":   "🟢 Must Play",
    "approved":    "⚪ Approved",
    "do-not-play": "🔴 Do Not Play",
  }
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] border leading-none whitespace-nowrap transition-all hover:scale-105 active:scale-95 ${styles[status]}`}
    >
      {labels[status]}
    </button>
  )
}

function MomentBadge({ moment, onRemove }: { moment: SongMoment; onRemove: () => void }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] border font-medium leading-none whitespace-nowrap group/badge cursor-pointer ${MOMENT_STYLES[moment]}`} onClick={onRemove}>
      {moment}
      <X className="h-2 w-2 opacity-0 group-hover/badge:opacity-100 transition-opacity" />
    </span>
  )
}

function MomentPicker({ current, onAdd }: { current: SongMoment[]; onAdd: (m: SongMoment) => void }) {
  const [open, setOpen] = useState(false)
  const available = MOMENT_OPTIONS.filter((m) => !current.includes(m))
  if (available.length === 0) return null
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] border border-dashed border-indigo-400/50 text-indigo-500 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors leading-none font-medium"
      >
        + Moment
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 4 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-0 top-[calc(100%+4px)] z-50 w-36 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl p-1.5 flex flex-col gap-0.5"
          >
            {available.map((m) => (
              <button
                key={m}
                onClick={() => { onAdd(m); setOpen(false) }}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-medium text-left transition-colors hover:bg-muted border border-transparent hover:border-border/60 ${MOMENT_STYLES[m]}`}
              >
                {m}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function TabSongs() {
  const STATUS_CYCLE: SongStatus[] = ["approved", "must-play", "do-not-play"]

  const [songs, setSongs] = useState<SongEntry[]>([
    { rank: 1, title: "Dancing Queen",          artist: "ABBA",               requests: 8, genre: "Pop",    status: "must-play",   moments: ["Peak Party"] },
    { rank: 2, title: "Can't Stop the Feeling", artist: "Justin Timberlake",  requests: 6, genre: "Pop",    status: "approved",    moments: ["Cocktail Hour"] },
    { rank: 3, title: "Uptown Funk",            artist: "Bruno Mars",         requests: 5, genre: "Funk",   status: "approved",    moments: [] },
    { rank: 4, title: "September",              artist: "Earth, Wind & Fire", requests: 4, genre: "Disco",  status: "do-not-play", moments: [] },
    { rank: 5, title: "Sweet Caroline",         artist: "Neil Diamond",       requests: 3, genre: "Classic",status: "approved",    moments: ["Dinner"] },
  ])

  const [tooltipSong, setTooltipSong] = useState<string | null>(null)

  function cycleStatus(title: string) {
    setSongs((prev) => prev.map((s) => {
      if (s.title !== title) return s
      const idx = STATUS_CYCLE.indexOf(s.status)
      return { ...s, status: STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length] }
    }))
  }

  function addMoment(title: string, moment: SongMoment) {
    setSongs((prev) => prev.map((s) => s.title === title ? { ...s, moments: [...s.moments, moment] } : s))
  }

  function removeMoment(title: string, moment: SongMoment) {
    setSongs((prev) => prev.map((s) => s.title === title ? { ...s, moments: s.moments.filter((m) => m !== moment) } : s))
  }

  function handleExportDJBrief() {
    const mustPlay  = songs.filter((s) => s.status === "must-play")
    const approved  = songs.filter((s) => s.status === "approved")
    const blacklist = songs.filter((s) => s.status === "do-not-play")

    const lines: string[] = [
      "DJ BRIEF — CHAPMAN WEDDING",
      "================================",
      "",
      "★ MUST PLAY",
      ...mustPlay.map((s) => `  • ${s.title} – ${s.artist} (${s.requests} req)${s.moments.length ? " | " + s.moments.join(", ") : ""}`),
      "",
      "✓ APPROVED",
      ...approved.map((s) => `  • ${s.title} – ${s.artist} (${s.requests} req)${s.moments.length ? " | " + s.moments.join(", ") : ""}`),
      "",
      "✗ DO NOT PLAY (BLACKLIST)",
      ...blacklist.map((s) => `  • ${s.title} – ${s.artist}`),
      "",
      `Generated: ${new Date().toLocaleDateString("en-US", { dateStyle: "long" })}`,
    ]

    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = "DJ_Brief_ChapmanWedding.txt"
    link.style.display = "none"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const mustPlayCount  = songs.filter((s) => s.status === "must-play").length
  const blacklistCount = songs.filter((s) => s.status === "do-not-play").length

  return (
    <motion.div key="songs" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col gap-3 h-full">

      {/* Header row */}
      <div className="flex items-center justify-between shrink-0">
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/70">DJ Briefing — Chapman Wedding</span>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 leading-none">{mustPlayCount} Must Play</span>
            {blacklistCount > 0 && <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 leading-none">{blacklistCount} Blacklisted</span>}
          </div>
        </div>
        <button
          onClick={handleExportDJBrief}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background text-[10px] font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm shrink-0"
        >
          <Download className="h-3 w-3" />
          Export DJ Brief
        </button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-background/60 overflow-hidden flex-1 flex flex-col">
        {/* Column headers */}
        <div className="grid grid-cols-[1.5rem_1fr_auto_auto] text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60 px-4 py-2 border-b border-border/60 bg-muted/30 gap-3">
          <span>#</span>
          <span>Song / Artist</span>
          <span className="text-center">Vibe / Moment</span>
          <span className="text-center">Status</span>
        </div>

        {/* Rows */}
        <div className="flex-1 overflow-y-auto">
          {songs.map((s, i) => {
            const isDNP = s.status === "do-not-play"
            const guests = GUEST_REQUESTS[s.title] ?? []
            return (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25, delay: i * 0.05 }}
                className={`grid grid-cols-[1.5rem_1fr_auto_auto] items-center px-4 py-2.5 text-xs border-b border-border/40 last:border-0 hover:bg-muted/30 transition-colors gap-3 ${isDNP ? "opacity-40" : ""}`}
              >
                {/* Rank */}
                <span className="text-muted-foreground/50 font-bold tabular-nums">{s.rank}</span>

                {/* Song info */}
                <div className="min-w-0">
                  <p className={`font-semibold text-foreground/90 truncate leading-snug transition-all ${isDNP ? "line-through decoration-red-500" : ""}`}>{s.title}</p>
                  <p className="text-[10px] text-muted-foreground/60 truncate">{s.artist}</p>
                  {/* Request count with guest tooltip */}
                  <div className="relative inline-flex items-center gap-1 mt-0.5 group/req">
                    <div className="h-1 rounded-full bg-primary/25" style={{ width: `${(s.requests / 8) * 32}px` }} />
                    <span
                      className="text-[10px] font-bold tabular-nums text-muted-foreground/60 cursor-default"
                      onMouseEnter={() => setTooltipSong(s.title)}
                      onMouseLeave={() => setTooltipSong(null)}
                    >
                      {s.requests} req
                    </span>
                    {/* Tooltip */}
                    <AnimatePresence>
                      {tooltipSong === s.title && guests.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: 4, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.95 }}
                          transition={{ duration: 0.14 }}
                          className="absolute left-0 bottom-[calc(100%+4px)] z-50 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl p-2.5"
                        >
                          <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/60 mb-1.5">Requested by</p>
                          <div className="flex flex-col gap-0.5">
                            {guests.map((g) => (
                              <div key={g} className="flex items-center gap-1.5">
                                <div className="h-1.5 w-1.5 rounded-full bg-indigo-400 shrink-0" />
                                <span className="text-[10px] text-foreground/80 font-medium leading-none">{g}</span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Vibe / Moment badges */}
                <div className="flex flex-col items-end gap-1 min-w-[100px] max-w-[120px]">
                  <div className="flex flex-wrap gap-1 justify-end">
                    {s.moments.map((m) => (
                      <MomentBadge key={m} moment={m} onRemove={() => removeMoment(s.title, m)} />
                    ))}
                  </div>
                  {!isDNP && <MomentPicker current={s.moments} onAdd={(m) => addMoment(s.title, m)} />}
                </div>

                {/* Status pill */}
                <div className="flex justify-end shrink-0">
                  <StatusPill status={s.status} onClick={() => cycleStatus(s.title)} />
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-3 shrink-0">
        <span className="text-[9px] text-muted-foreground/40 font-medium">Click status pill to cycle · Click moment tag to remove</span>
      </div>
    </motion.div>
  )
}

// ─── Seating data ────────────────────────────────────────────────────────────

const INITIAL_SEATING_TABLES: STable[] = [
  { id: "t1",  label: "VIP Table 1",                capacity: 10, guests: [
    { id: "s1",  name: "Chloe Thompson", accompanying: [{ name: "Daniel Thompson", role: "Spouse", isChild: false }] },
    { id: "s2",  name: "Marcus Tan",     accompanying: [{ name: "Priya Tan", role: "Spouse", isChild: false }, { name: "Leo Tan", role: "Brother", isChild: false }] },
    { id: "s3",  name: "Tom Kowalski",   accompanying: [{ name: "Lisa Kowalski", role: "Spouse", isChild: false }] },
    { id: "s4",  name: "Iris Quentin",   accompanying: [{ name: "Marc Quentin", role: "Spouse", isChild: false }, { name: "Lena Quentin", role: "Child", isChild: true, childAge: "3-12 yrs" }] },
  ]},
  { id: "t2",  label: "Groom Family",               capacity: 12, guests: [
    { id: "s5",  name: "Robert Dalton",  accompanying: [{ name: "Claire Dalton", role: "Spouse", isChild: false }] },
    { id: "s6",  name: "Nina Petrov" },
    { id: "s7",  name: "Carlos Mendez",  accompanying: [{ name: "Sofia Mendez", role: "Spouse", isChild: false }, { name: "Mateo Mendez", role: "Child", isChild: true, childAge: "0-3 yrs" }] },
    { id: "s8",  name: "Sarah Wilson",   accompanying: [{ name: "Tom Wilson", role: "Spouse", isChild: false }] },
    { id: "s9",  name: "Jake Lawson" },
    { id: "s10", name: "Mia Fischer",    accompanying: [{ name: "Erik Fischer", role: "Partner", isChild: false }, { name: "Anna Fischer", role: "Sister", isChild: false }] },
  ]},
  { id: "t3",  label: "Bride Family",               capacity: 10, guests: [
    { id: "s11", name: "Felix Gruber",   accompanying: [{ name: "Anna Gruber", role: "Spouse", isChild: false }] },
    { id: "s12", name: "Hana Sato" },
    { id: "s13", name: "Omar Khalid",    accompanying: [{ name: "Fatima Khalid", role: "Spouse", isChild: false }, { name: "Yusuf Khalid", role: "Child", isChild: true, childAge: "3-12 yrs" }] },
    { id: "s14", name: "Zoe Adams",      accompanying: [{ name: "Ryan Adams", role: "Partner", isChild: false }] },
  ]},
  { id: "t4",  label: "Groom Uni Friends",          capacity: 12, guests: [
    { id: "s15", name: "Tara Nolan",     accompanying: [{ name: "Ciaran Nolan", role: "Spouse", isChild: false }] },
    { id: "s16", name: "Ben Ortega" },
    { id: "s17", name: "Sam Upton",      accompanying: [{ name: "Kate Upton", role: "Partner", isChild: false }] },
    { id: "s18", name: "Will Zhao",      accompanying: [{ name: "Mei Zhao", role: "Spouse", isChild: false }] },
    { id: "s19", name: "Amy Chen",       accompanying: [{ name: "David Chen", role: "Spouse", isChild: false }, { name: "Grace Chen", role: "Mother", isChild: false }, { name: "Oliver Chen", role: "Child", isChild: true, childAge: "0-3 yrs" }] },
  ]},
  { id: "t5",  label: "Bride HS Friends",           capacity: 12, guests: [
    { id: "s20", name: "Nora Jensen",    accompanying: [{ name: "Erik Jensen", role: "Spouse", isChild: false }] },
    { id: "s21", name: "Diego Reyes" },
    { id: "s22", name: "Lena Müller",    accompanying: [{ name: "Hans Müller", role: "Spouse", isChild: false }, { name: "Klaus Müller", role: "Father", isChild: false }] },
    { id: "s23", name: "Kai Nakamura",   accompanying: [{ name: "Yuki Nakamura", role: "Spouse", isChild: false }] },
    { id: "s24", name: "Ava Brooks",     accompanying: [{ name: "Jake Brooks", role: "Spouse", isChild: false }, { name: "Pam Brooks", role: "Sister", isChild: false }, { name: "Noah Brooks", role: "Child", isChild: true, childAge: "3-12 yrs" }] },
  ]},
  { id: "t6",  label: "Work Colleagues",            capacity: 10, guests: [
    { id: "s25", name: "Ethan Cole",     accompanying: [{ name: "Jessica Cole", role: "Spouse", isChild: false }] },
    { id: "s26", name: "Maya Patel",     accompanying: [{ name: "Raj Patel", role: "Spouse", isChild: false }, { name: "Aiden Patel", role: "Child", isChild: true, childAge: "0-3 yrs" }] },
    { id: "s27", name: "Ryan Walsh" },
    { id: "s28", name: "Sophia Laurent", accompanying: [{ name: "Pierre Laurent", role: "Spouse", isChild: false }, { name: "Cecile Laurent", role: "Sister", isChild: false }] },
  ]},
  { id: "t7",  label: "Groom HS Friends",           capacity: 10, guests: [
    { id: "s29", name: "Zara Okafor",    accompanying: [{ name: "Chidi Okafor", role: "Spouse", isChild: false }] },
    { id: "s30", name: "Noah Fischer" },
    { id: "s31", name: "Isabel Sousa",   accompanying: [{ name: "Pedro Sousa", role: "Spouse", isChild: false }, { name: "Beatriz Sousa", role: "Child", isChild: true, childAge: "3-12 yrs" }] },
    { id: "s32", name: "Jack Murray",    accompanying: [{ name: "Laura Murray", role: "Partner", isChild: false }] },
    { id: "s33", name: "Freya Andersen", accompanying: [{ name: "Lars Andersen", role: "Spouse", isChild: false }] },
  ]},
  { id: "t8",  label: "International Guests",       capacity: 12, guests: [
    { id: "s34", name: "Oscar Hernandez",accompanying: [{ name: "Lucia Hernandez", role: "Spouse", isChild: false }] },
    { id: "s35", name: "Ella Thornton",  accompanying: [{ name: "James Thornton", role: "Spouse", isChild: false }, { name: "Lily Thornton", role: "Child", isChild: true, childAge: "3-12 yrs" }] },
    { id: "s36", name: "Hugo Renard",    accompanying: [{ name: "Camille Renard", role: "Spouse", isChild: false }] },
    { id: "s37", name: "Amira Hassan" },
    { id: "s38", name: "Connor Blake",   accompanying: [{ name: "Emma Blake", role: "Partner", isChild: false }] },
    { id: "s39", name: "Yuki Tanaka",    accompanying: [{ name: "Kenji Tanaka", role: "Spouse", isChild: false }] },
  ]},
  { id: "t9",  label: "Bride Uni Friends",          capacity: 12, guests: [
    { id: "s40", name: "Leila Abbasi",   accompanying: [{ name: "Dariush Abbasi", role: "Spouse", isChild: false }] },
    { id: "s41", name: "Matteo Rossi" },
    { id: "s42", name: "Chloe Dubois",   accompanying: [{ name: "Antoine Dubois", role: "Spouse", isChild: false }, { name: "Isabelle Dubois", role: "Mother", isChild: false }] },
    { id: "s43", name: "Andre Martin",   accompanying: [{ name: "Sophie Martin", role: "Partner", isChild: false }] },
    { id: "s44", name: "Hina Yamamoto",  accompanying: [{ name: "Takeshi Yamamoto", role: "Spouse", isChild: false }] },
  ]},
  { id: "t10", label: "Extended Family",            capacity: 10, guests: [
    { id: "s45", name: "Victor Sorin",   accompanying: [{ name: "Elena Sorin", role: "Spouse", isChild: false }] },
    { id: "s46", name: "Dana Popescu",   accompanying: [{ name: "Andrei Popescu", role: "Spouse", isChild: false }, { name: "Mia Popescu", role: "Child", isChild: true, childAge: "3-12 yrs" }] },
    { id: "s47", name: "Ravi Nair" },
    { id: "s48", name: "Ingrid Holm",    accompanying: [{ name: "Bjorn Holm", role: "Spouse", isChild: false }] },
    { id: "s49", name: "Felix Bauer",    accompanying: [{ name: "Lena Bauer", role: "Partner", isChild: false }] },
  ]},
  { id: "t11", label: "Childhood Friends",          capacity: 12, guests: [
    { id: "s50", name: "Pierre Leclerc", accompanying: [{ name: "Marie Leclerc", role: "Spouse", isChild: false }] },
    { id: "s51", name: "Alina Kozlov",   accompanying: [{ name: "Ivan Kozlov", role: "Spouse", isChild: false }, { name: "Vera Kozlov", role: "Mother", isChild: false }] },
    { id: "s52", name: "Sam Ashford" },
    { id: "s53", name: "Mei Lin",        accompanying: [{ name: "Wei Lin", role: "Spouse", isChild: false }, { name: "Jun Lin", role: "Brother", isChild: false }] },
    { id: "s54", name: "Tobias Weber",   accompanying: [{ name: "Hannah Weber", role: "Spouse", isChild: false }, { name: "Emil Weber", role: "Child", isChild: true, childAge: "3-12 yrs" }] },
  ]},
  { id: "t12", label: "VIP Table 2",                capacity: 20, guests: [
    { id: "s55", name: "Clara Fontaine", accompanying: [{ name: "Laurent Fontaine", role: "Spouse", isChild: false }] },
    { id: "s56", name: "Arjun Singh",    accompanying: [{ name: "Priya Singh", role: "Spouse", isChild: false }, { name: "Rohan Singh", role: "Child", isChild: true, childAge: "3-12 yrs" }] },
    { id: "s57", name: "Natalie Park" },
    { id: "s58", name: "Stefan Braun",   accompanying: [{ name: "Heike Braun", role: "Spouse", isChild: false }] },
    { id: "s59", name: "Fiona Walsh" },
    { id: "s60", name: "Leo Kim",        accompanying: [{ name: "Soo-Yeon Kim", role: "Spouse", isChild: false }] },
    { id: "s61", name: "Daria Volkov",   accompanying: [{ name: "Alexei Volkov", role: "Spouse", isChild: false }, { name: "Katya Volkov", role: "Child", isChild: true, childAge: "0-3 yrs" }] },
    { id: "s62", name: "Hans Mueller",   accompanying: [{ name: "Ingrid Mueller", role: "Spouse", isChild: false }] },
    { id: "s63", name: "Yuna Park",      accompanying: [{ name: "Joon Park", role: "Spouse", isChild: false }] },
  ]},
]

const INITIAL_UNSEATED: SGuest[] = [
  { id: "g1", name: "Ahmet Yılmaz",    accompanying: [{ name: "Zeynep Yılmaz", role: "Spouse", isChild: false }, { name: "Burak Yılmaz", role: "Brother", isChild: false }] },
  { id: "g2", name: "Elena Rodriguez", accompanying: [{ name: "Marco Rodriguez", role: "Partner", isChild: false }] },
  { id: "g3", name: "James Holt" },
  { id: "g4", name: "Michael Scott" },
  { id: "g5", name: "Sarah Connor" },
  { id: "g6", name: "Olivia Chen" },
]

// ─── SVG Table Icon ──────────────────────────────────────────────────────────

// Uniform monochrome dot color — semantic elegance over rainbow
const GUEST_DOT_FILLED = "#64748b"   // slate-500

function TableSVGIcon({ capacity, filled, isDropTarget, isFull }: { capacity: number; filled: number; isDropTarget: boolean; isFull: boolean }) {
  const W = 80, H = 68, TABLE_W = 42, TABLE_H = 24
  const TABLE_X = (W - TABLE_W) / 2, TABLE_Y = (H - TABLE_H) / 2, TR = 5
  const topCount = Math.ceil(capacity / 2), bottomCount = Math.floor(capacity / 2)
  const SEAT_R = 5, SEAT_GAP = TABLE_W / (topCount + 1)
  const seats: { cx: number; cy: number; idx: number }[] = []
  for (let i = 0; i < topCount; i++) seats.push({ cx: TABLE_X + SEAT_GAP * (i + 1), cy: TABLE_Y - SEAT_R - 4, idx: i })
  for (let i = 0; i < bottomCount; i++) { const gap = TABLE_W / (bottomCount + 1); seats.push({ cx: TABLE_X + gap * (i + 1), cy: TABLE_Y + TABLE_H + SEAT_R + 4, idx: topCount + i }) }
  const dropColor = "#6366f1"
  const tableFill = isDropTarget ? "rgba(99,102,241,0.10)" : isFull ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.07)"
  const tableStroke = isDropTarget ? dropColor : isFull ? "#d1d5db" : "#e2e8f0"
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none" style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.10))" }}>
      {/* table surface shadow */}
      <rect x={TABLE_X + 1} y={TABLE_Y + 2} width={TABLE_W} height={TABLE_H} rx={TR} fill="rgba(0,0,0,0.07)" />
      {/* table surface */}
      <rect x={TABLE_X} y={TABLE_Y} width={TABLE_W} height={TABLE_H} rx={TR} fill={tableFill} stroke={tableStroke} strokeWidth="1.5" className="transition-all duration-200" />
      {/* inner highlight */}
      <rect x={TABLE_X + 2} y={TABLE_Y + 1.5} width={TABLE_W - 4} height={6} rx={3} fill="rgba(255,255,255,0.15)" />
      {seats.map((s) => {
        const isSeated = s.idx < filled
          const dotColor = isSeated ? (isDropTarget ? dropColor : GUEST_DOT_FILLED) : "transparent"
        const seatStroke = isSeated ? dotColor : tableStroke
        return (
          <g key={s.idx}>
            {/* seat shadow */}
            {isSeated && <circle cx={s.cx + 0.5} cy={s.cy + 1} r={SEAT_R} fill="rgba(0,0,0,0.10)" />}
            <circle cx={s.cx} cy={s.cy} r={SEAT_R} fill={dotColor} stroke={seatStroke} strokeWidth="1.2" opacity={isSeated ? 1 : 0.35} className="transition-all duration-200" />
          </g>
        )
      })}
      {isDropTarget && <rect x={TABLE_X - 3} y={TABLE_Y - 3} width={TABLE_W + 6} height={TABLE_H + 6} rx={TR + 2} fill="none" stroke={dropColor} strokeWidth="1.5" strokeDasharray="4 3" opacity="0.6" />}
    </svg>
  )
}

// ─── Seating Table Circle ────────────────────────────────────────────────────

function SeatingTableCircle({ table, isDropTarget, tableRef, onSelect }: { table: STable; isDropTarget: boolean; tableRef: React.RefObject<HTMLDivElement>; onSelect: () => void }) {
  const filled = tableHeadcount(table.guests), full = filled >= table.capacity, pct = Math.round((filled / table.capacity) * 100)
  return (
    <div ref={tableRef} onClick={onSelect} data-table-id={table.id} className={`flex flex-col items-center gap-1 select-none cursor-pointer rounded-xl p-2 transition-all duration-200 ${isDropTarget ? "bg-primary/10 ring-2 ring-primary/50 shadow-[0_0_18px_rgba(99,102,241,0.25)]" : full ? "opacity-70 hover:opacity-90" : "hover:bg-foreground/5 hover:shadow-sm"}`}>
      <div className="relative">
        <TableSVGIcon capacity={table.capacity} filled={filled} isDropTarget={isDropTarget} isFull={full} />
        {isDropTarget && <div className="absolute inset-0 rounded-lg ring-1 ring-primary/20 animate-pulse" />}
      </div>
        <div className="flex flex-col items-center gap-0.5 max-w-[88px]">
          <span className="text-[9px] font-bold text-foreground/80 leading-tight text-center whitespace-normal w-full line-clamp-2">{table.label}</span>
        <span className={`text-[9px] tabular-nums leading-none font-medium ${full ? "text-muted-foreground/50" : isDropTarget ? "text-primary" : "text-muted-foreground/55"}`}>
          {filled}/{table.capacity}{full && <span className="ml-1 text-[8px] font-bold uppercase tracking-wide opacity-60">full</span>}
        </span>
        <div className="w-10 h-0.5 rounded-full bg-border/50 overflow-hidden mt-0.5">
          <div className={`h-full rounded-full transition-all duration-300 ${full ? "bg-foreground/30" : isDropTarget ? "bg-primary" : "bg-foreground/40"}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  )
}

// ─── Seating Table Modal ─────────────────────────────────────────────────────

function SeatingTableModal({ table, onClose, onRemoveGuest }: { table: STable; onClose: () => void; onRemoveGuest: (guestId: string, tableId: string) => void }) {
  const filled = tableHeadcount(table.guests), pct = Math.round((filled / table.capacity) * 100)
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="absolute inset-0 z-40 rounded-xl bg-black/10 backdrop-blur-[1px]" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 8 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0 z-50 flex flex-col bg-card overflow-hidden rounded-xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/40 shrink-0">
          <div className="flex items-center gap-3">
            <div className="shrink-0 opacity-70"><TableSVGIcon capacity={table.capacity} filled={filled} isDropTarget={false} isFull={filled >= table.capacity} /></div>
            <div>
              <p className="text-xs font-bold tracking-tight">{table.label}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{filled}/{table.capacity} seats filled · {table.capacity - filled} available</p>
              <div className="w-24 h-0.5 rounded-full bg-border/50 overflow-hidden mt-1">
                <div className={`h-full rounded-full transition-all duration-500 ${filled >= table.capacity ? "bg-foreground/30" : "bg-foreground/60"}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>
          <button onClick={onClose} className="h-6 w-6 rounded-full flex items-center justify-center border border-border/60 bg-background/80 hover:bg-muted transition-colors"><X className="h-3 w-3 text-muted-foreground" /></button>
        </div>
        <div className="flex items-center justify-between px-4 py-1.5 border-b border-border/40 bg-muted/20 shrink-0">
          <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/50">RSVP Group</span>
          <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/50">Party</span>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          {table.guests.length === 0 ? (
            <div className="flex items-center justify-center h-full"><p className="text-xs text-muted-foreground/50">No guests at this table yet.</p></div>
          ) : (
            <div className="flex flex-col gap-2">
              <AnimatePresence>
                {table.guests.map((g, i) => {
                  const accompanyingAdults = (g.accompanying ?? []).filter((a) => !a.isChild)
                  const accompanyingChildren = (g.accompanying ?? []).filter((a) => a.isChild)
                  const total = groupHeadcount(g)
                  return (
                    <motion.div key={g.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8, scale: 0.9 }} transition={{ duration: 0.16, delay: i * 0.03 }} className="group rounded-xl border border-border/50 bg-background/70 hover:border-foreground/20 transition-all overflow-hidden">
                      <div className="flex items-center justify-between gap-2 px-3 pt-2.5 pb-1.5">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div className="h-6 w-6 rounded-full bg-slate-100 dark:bg-slate-800 border border-border/60 flex items-center justify-center shrink-0"><span className="text-[8px] font-bold text-slate-500 dark:text-slate-400 tracking-tight">{g.name.split(" ").filter(Boolean).slice(0, 2).map((n) => n[0].toUpperCase()).join("")}</span></div>
                          <div className="min-w-0">
                            <span className="text-[11px] font-bold text-foreground/90 truncate block leading-snug">{g.name}{total > 1 && <span className="ml-1 text-[9px] text-muted-foreground/55 font-medium">(+{total - 1})</span>}</span>
                            <span className="text-[9px] text-muted-foreground/50 leading-none">Primary Guest</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-foreground/[0.06] border border-border/60 text-foreground/60 leading-none tabular-nums">{total} {total === 1 ? "person" : "people"}</span>
                            <button onClick={() => onRemoveGuest(g.id, table.id)} className="h-5 w-5 rounded-full border border-border/40 bg-muted/60 flex items-center justify-center hover:border-red-400/60 hover:bg-red-500/10 transition-all"><X className="h-2.5 w-2.5 text-slate-400 hover:text-red-500 transition-colors" /></button>
                        </div>
                      </div>
                      {(g.accompanying?.length ?? 0) > 0 && (
                        <div className="px-3 pb-2.5 flex flex-col gap-1 border-t border-border/30 pt-1.5 mt-0.5">
                          {accompanyingAdults.map((a, ai) => (
                            <div key={ai} className="flex items-center gap-2"><div className="w-3.5 h-px bg-border/50 ml-2.5 shrink-0" /><span className="text-[10px] text-foreground/70 leading-none truncate flex-1">{a.name}</span><span className="text-[8px] text-muted-foreground/50 shrink-0 italic">{a.role}</span></div>
                          ))}
                          {accompanyingChildren.map((a, ci) => (
                            <div key={ci} className="flex items-center gap-2">
                              <div className="w-3.5 h-px bg-border/50 ml-2.5 shrink-0" />
                              <span className="text-[10px] text-foreground/70 leading-none truncate flex-1">{a.name}</span>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-[8px] text-muted-foreground/50 italic">{a.role}</span>
                                  {a.childAge && <span className={`text-[8px] font-bold px-2 py-0.5 rounded-md border leading-none ${a.childAge === "0-3 yrs" ? "bg-blue-50 dark:bg-blue-500/10 border-blue-300/50 dark:border-blue-400/30 text-blue-600 dark:text-blue-400" : "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-300/50 dark:border-emerald-400/30 text-emerald-600 dark:text-emerald-400"}`}>Child: {a.childAge}</span>}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
          <div className="px-4 pb-3 pt-2 shrink-0">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/50">Seat Occupancy</span>
              <span className="text-[9px] font-bold tabular-nums text-muted-foreground/60">{filled}/{table.capacity}</span>
            </div>
            <div className="h-1 w-full rounded-full bg-border/50 overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-500 ${filled >= table.capacity ? "bg-slate-400 dark:bg-slate-500" : "bg-foreground/50"}`} style={{ width: `${pct}%` }} />
            </div>
            <p className="text-[9px] text-muted-foreground/40 mt-1 text-right">{table.capacity - filled} seats available</p>
          </div>
      </motion.div>
    </>
  )
}

// ─── Tab: Seating ────────────────────────────────────────────────────────────

function TabSeating({ selectedTable, setSelectedTable, tables, setTables, unseated, setUnseated }: { selectedTable: STable | null; setSelectedTable: (t: STable | null) => void; tables: STable[]; setTables: React.Dispatch<React.SetStateAction<STable[]>>; unseated: SGuest[]; setUnseated: React.Dispatch<React.SetStateAction<SGuest[]>> }) {
  const [dropTarget, setDropTarget] = useState<string | null>(null)
  const [droppedId, setDroppedId] = useState<string | null>(null)
  const tableRefs = useRef<Record<string, React.RefObject<HTMLDivElement>>>({})
  tables.forEach((t) => { if (!tableRefs.current[t.id]) tableRefs.current[t.id] = React.createRef<HTMLDivElement>() })
  const totalSeated = tables.reduce((s, t) => s + tableHeadcount(t.guests), 0)

  function getTableAtPoint(pageX: number, pageY: number): string | null {
    const cx = pageX - window.scrollX, cy = pageY - window.scrollY
    const tableElements = document.querySelectorAll("[data-table-id]")
    let found: string | null = null
    tableElements.forEach((el) => { const rect = el.getBoundingClientRect(); if (cx >= rect.left && cx <= rect.right && cy >= rect.top && cy <= rect.bottom) found = el.getAttribute("data-table-id") })
    return found
  }

  function handleDrop(guest: SGuest, x: number, y: number) {
    const hit = getTableAtPoint(x, y); setDropTarget(null)
    if (!hit) return
    const target = tables.find((t) => t.id === hit); if (!target) return
    if (tableHeadcount(target.guests) + groupHeadcount(guest) > target.capacity) return
    setDroppedId(guest.id)
    setTables((prev) => prev.map((t) => t.id === hit ? { ...t, guests: [...t.guests, guest] } : t))
    setTimeout(() => { setUnseated((prev) => prev.filter((g) => g.id !== guest.id)); setDroppedId(null) }, 200)
  }

  return (
    <motion.div key="seating" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col gap-2 h-full">
      <div className="flex items-center justify-between shrink-0">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/70">Seating Layout</span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground/50 tabular-nums">{totalSeated}/143 guests seated</span>
          {unseated.length > 0 && <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400">{unseated.reduce((s, g) => s + groupHeadcount(g), 0)} unseated</span>}
        </div>
      </div>
      <div className="flex gap-2.5 flex-1 min-h-0 overflow-visible pb-4">
        <div className="flex-1 min-w-0 overflow-visible" style={{ position: "relative", zIndex: 0 }}>
          <div className="grid grid-cols-3 gap-1.5 place-items-center py-1 pointer-events-auto">
            {tables.map((t) => <SeatingTableCircle key={t.id} table={t} isDropTarget={dropTarget === t.id} tableRef={tableRefs.current[t.id] as React.RefObject<HTMLDivElement>} onSelect={() => setSelectedTable(t)} />)}
          </div>
        </div>
        <div className="w-px bg-border/60 shrink-0" />
        <div className="w-[106px] shrink-0 flex flex-col gap-2" style={{ zIndex: 50, position: "relative" }}>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60 leading-tight">Unseated ({unseated.reduce((s, g) => s + groupHeadcount(g), 0)})</span>
          <div className="flex flex-col gap-1.5 overflow-visible flex-1 pr-0.5">
            <AnimatePresence>
              {unseated.map((g) => {
                const adults = groupAdults(g), children = groupChildren(g), accompanyingChildren = (g.accompanying ?? []).filter((a) => a.isChild), total = groupHeadcount(g)
                return (
                  <motion.div key={g.id} layout initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={droppedId === g.id ? { opacity: 0, scale: 0.5, y: -8, filter: "blur(4px)", transition: { duration: 0.18, ease: "easeIn" } } : { opacity: 0, x: 10, scale: 0.88, transition: { duration: 0.2 } }} transition={{ duration: 0.2 }} drag dragSnapToOrigin={droppedId !== g.id} dragElastic={0} dragMomentum={false} onDrag={(_, info) => setDropTarget(getTableAtPoint(info.point.x, info.point.y))} onDragEnd={(_, info) => handleDrop(g, info.point.x, info.point.y)} whileDrag={{ scale: 1.08, zIndex: 9999, boxShadow: "0 16px 40px rgba(0,0,0,0.28)", opacity: 0.97, cursor: "grabbing" }} whileHover={{ scale: 1.03 }} className="guest-drag-card flex flex-col gap-1 px-2.5 py-2 rounded-xl border border-border bg-card shadow-sm select-none cursor-grab active:cursor-grabbing w-full" style={{ touchAction: "none" }}>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-semibold text-foreground/85 leading-none truncate flex-1">{g.name}</span>
                      {total > 1 && <span className="text-[8px] text-muted-foreground/60 font-medium shrink-0 leading-none">×{total}</span>}
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[8px] px-1 py-0.5 rounded-full bg-foreground/[0.07] border border-border/60 text-muted-foreground/70 font-medium leading-none tabular-nums">{adults}A</span>
                      {children > 0 && accompanyingChildren.map((ac, ci) => <span key={ci} className={`text-[8px] px-1 py-0.5 rounded-full border font-semibold leading-none ${ac.childAge === "0-3 yrs" ? "bg-blue-500/10 border-blue-400/30 text-blue-600 dark:text-blue-400" : "bg-emerald-500/10 border-emerald-400/30 text-emerald-600 dark:text-emerald-400"}`}>1C</span>)}
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
            {unseated.length === 0 && <p className="text-[10px] text-emerald-500 font-medium pt-1">All seated!</p>}
          </div>
          <p className="text-[9px] text-muted-foreground/40 leading-snug shrink-0">Drag → drop on table</p>
        </div>
      </div>
    </motion.div>
  )
}

// ─── Guest mock data ─────────────────────────────────────────────────────────

const MOCK_GUESTS: MockGuest[] = [
  { id: 1,  name: "Ahmet Yılmaz",   initials: "AY", group: "Yılmaz Family",    status: "Attending", meal: "Filet Mignon",    allergy: "Peanut",      hotel: "Ritz-Carlton",   shuttle: "Route A", color: "bg-indigo-500", accompanying: [{ name: "Ayşe Yılmaz", relation: "Spouse", age: "Adult",    meal: "Salmon",     allergy: null }, { name: "Can Yılmaz", relation: "Child", age: "3-12 yrs", meal: "Kids Menu", allergy: null }] },
  { id: 2,  name: "Elena Rossi",    initials: "ER", group: "Solo",             status: "Attending", meal: "Vegan Risotto",   allergy: "Gluten-Free", hotel: "Grand Hyatt",    shuttle: "Route B", color: "bg-rose-500",   accompanying: [] },
  { id: 3,  name: "James Holt",     initials: "JH", group: "Holt Family",     status: "Attending", meal: "Filet Mignon",    allergy: null,          hotel: "Ritz-Carlton",   shuttle: "Route A", color: "bg-slate-700",  accompanying: [{ name: "Claire Holt", relation: "Spouse", age: "Adult", meal: "Salmon", allergy: "Shellfish" }] },
  { id: 4,  name: "Priya Sharma",   initials: "PS", group: "Sharma Group",    status: "Attending", meal: "Vegan Risotto",   allergy: "Dairy",       hotel: "Grand Hyatt",    shuttle: "Route B", color: "bg-violet-500", accompanying: [{ name: "Raj Sharma", relation: "Spouse", age: "Adult", meal: "Filet Mignon", allergy: null }, { name: "Arya Sharma", relation: "Child", age: "3-12 yrs", meal: "Kids Menu", allergy: "Dairy" }] },
  { id: 5,  name: "Tom Kowalski",   initials: "TK", group: "Kowalski Family", status: "Attending", meal: "Chicken Supreme", allergy: null,          hotel: "Ritz-Carlton",   shuttle: "Route A", color: "bg-amber-600",  accompanying: [{ name: "Lisa Kowalski", relation: "Spouse", age: "Adult", meal: "Chicken Supreme", allergy: null }, { name: "Noah Kowalski", relation: "Child", age: "3-12 yrs", meal: "Kids Menu", allergy: null }, { name: "Mia Kowalski", relation: "Child", age: "0-3 yrs", meal: "Kids Menu", allergy: null }] },
  { id: 6,  name: "Sarah Mitchell", initials: "SM", group: "Solo",            status: "Pending",   meal: "—",              allergy: null,          hotel: "—",              shuttle: "—",       color: "bg-teal-500",   accompanying: [] },
  { id: 7,  name: "Marcus Webb",    initials: "MW", group: "Webb Family",     status: "Pending",   meal: "—",              allergy: null,          hotel: "—",              shuttle: "—",       color: "bg-cyan-600",   accompanying: [{ name: "Diane Webb", relation: "Spouse", age: "Adult", meal: "—", allergy: null }] },
  { id: 8,  name: "Olivia Chen",    initials: "OC", group: "Chen Party",      status: "Pending",   meal: "—",              allergy: null,          hotel: "—",              shuttle: "—",       color: "bg-pink-500",   accompanying: [{ name: "David Chen", relation: "Spouse", age: "Adult", meal: "—", allergy: null }, { name: "Lily Chen", relation: "Child", age: "0-3 yrs", meal: "—", allergy: null }] },
  { id: 9,  name: "Daniel Park",    initials: "DP", group: "Solo",            status: "Pending",   meal: "—",              allergy: null,          hotel: "—",              shuttle: "—",       color: "bg-sky-600",    accompanying: [] },
  { id: 10, name: "Rachel Torres",  initials: "RT", group: "Torres Family",   status: "Pending",   meal: "—",              allergy: null,          hotel: "—",              shuttle: "—",       color: "bg-orange-500", accompanying: [{ name: "Miguel Torres", relation: "Spouse", age: "Adult", meal: "—", allergy: null }] },
  { id: 11, name: "Victor Laine",   initials: "VL", group: "Solo",            status: "Pending",   meal: "—",              allergy: null,          hotel: "—",              shuttle: "—",       color: "bg-lime-600",   accompanying: [] },
  { id: 12, name: "Sophie Durant",  initials: "SD", group: "Durant Group",    status: "Declined",  meal: "—",              allergy: null,          hotel: "—",              shuttle: "—",       color: "bg-red-400",    accompanying: [{ name: "Paul Durant", relation: "Spouse", age: "Adult", meal: "—", allergy: null }] },
]

// ─── Tab: Guests ─────────────────────────────────────────────────────────────

const DIETARY_OPTIONS = ["Peanut-Free", "Vegan", "Gluten-Free", "Dairy-Free"] as const
const LOGISTICS_OPTIONS = ["Ritz-Carlton", "Marriott", "Route A", "Route B"] as const
type DietaryFilter = typeof DIETARY_OPTIONS[number]
type LogisticsFilter = typeof LOGISTICS_OPTIONS[number]

function TabGuests() {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<"All" | "Attending" | "Pending" | "Declined">("All")
  const [filterOpen, setFilterOpen] = useState(false)
  const [dietaryFilters, setDietaryFilters] = useState<Set<DietaryFilter>>(new Set())
  const [logisticsFilters, setLogisticsFilters] = useState<Set<LogisticsFilter>>(new Set())
  const filterRef = useRef<HTMLDivElement>(null)

  const totalActiveFilters = dietaryFilters.size + logisticsFilters.size

  // Close popover on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) setFilterOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  function toggleDietary(v: DietaryFilter) {
    setDietaryFilters((prev) => { const s = new Set(prev); s.has(v) ? s.delete(v) : s.add(v); return s })
  }
  function toggleLogistics(v: LogisticsFilter) {
    setLogisticsFilters((prev) => { const s = new Set(prev); s.has(v) ? s.delete(v) : s.add(v); return s })
  }
  function clearAllFilters() { setDietaryFilters(new Set()); setLogisticsFilters(new Set()) }

  const counts = { All: 150, Attending: 143, Pending: 6, Declined: 1 }

  const displayedGuests = MOCK_GUESTS.filter((g) => {
    if (statusFilter !== "All" && g.status !== statusFilter) return false
    if (search !== "" && !g.name.toLowerCase().includes(search.toLowerCase()) && !g.group.toLowerCase().includes(search.toLowerCase())) return false
    if (dietaryFilters.size > 0) {
      const guestAllergies = [g.allergy, ...g.accompanying.map((a) => a.allergy)].filter(Boolean) as string[]
      const matches = Array.from(dietaryFilters).every((f) => guestAllergies.some((a) => a.toLowerCase().includes(f.toLowerCase().replace("-free", "").trim()) || a === f))
      if (!matches) return false
    }
    if (logisticsFilters.size > 0) {
      const matchHotel = Array.from(logisticsFilters).filter((f) => f === "Ritz-Carlton" || f === "Marriott")
      const matchShuttle = Array.from(logisticsFilters).filter((f) => f === "Route A" || f === "Route B")
      if (matchHotel.length > 0 && !matchHotel.some((h) => g.hotel.includes(h))) return false
      if (matchShuttle.length > 0 && !matchShuttle.some((r) => g.shuttle === r)) return false
    }
    return true
  })

  const statusBadge = (s: "Attending" | "Pending" | "Declined") => {
    if (s === "Attending") return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">Attending</span>
    if (s === "Pending")   return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">Pending</span>
    return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400">Declined</span>
  }
  const filterPills: { key: "All" | "Attending" | "Pending" | "Declined"; label: string }[] = [
    { key: "All",       label: `All (${counts.All})`             },
    { key: "Attending", label: `Attending (${counts.Attending})` },
    { key: "Pending",   label: `Pending (${counts.Pending})`     },
    { key: "Declined",  label: `Declined (${counts.Declined})`   },
  ]

  const hasActiveFilters = totalActiveFilters > 0

  return (
    <motion.div key="guests" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col h-full gap-3 min-h-0">
      <div className="flex items-center gap-2 flex-wrap shrink-0">
        <div className="relative w-40 shrink-0">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 pointer-events-none" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search guests…" className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all" />
        </div>

        {/* Filter button + popover */}
        <div className="relative shrink-0" ref={filterRef}>
          <button
            onClick={() => setFilterOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border bg-background transition-colors ${hasActiveFilters ? "border-indigo-500/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/5" : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"}`}
          >
            <SlidersHorizontal size={12} />
            {hasActiveFilters ? `Filter • ${totalActiveFilters}` : "Filter"}
          </button>

          <AnimatePresence>
            {filterOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="absolute left-0 top-[calc(100%+6px)] z-50 w-64 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-xl p-3 flex flex-col gap-3"
              >
                {/* Dietary section */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/60">Dietary</span>
                  <div className="flex flex-wrap gap-1">
                    {DIETARY_OPTIONS.map((opt) => {
                      const active = dietaryFilters.has(opt)
                      return (
                        <button
                          key={opt}
                          onClick={() => toggleDietary(opt)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors ${active ? "bg-indigo-500 border-indigo-500 text-white" : "bg-background border-border text-muted-foreground hover:border-indigo-400/60 hover:text-indigo-600 dark:hover:text-indigo-400"}`}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Logistics section */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/60">Logistics</span>
                  <div className="flex flex-wrap gap-1">
                    {LOGISTICS_OPTIONS.map((opt) => {
                      const active = logisticsFilters.has(opt)
                      return (
                        <button
                          key={opt}
                          onClick={() => toggleLogistics(opt)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors ${active ? "bg-indigo-500 border-indigo-500 text-white" : "bg-background border-border text-muted-foreground hover:border-indigo-400/60 hover:text-indigo-600 dark:hover:text-indigo-400"}`}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Divider + Clear All */}
                <div className="border-t border-border/60 pt-2">
                  <button
                    onClick={() => { clearAllFilters(); setFilterOpen(false) }}
                    className="w-full text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors py-0.5"
                  >
                    Clear All
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-1 flex-wrap flex-1">
          {filterPills.map((p) => <button key={p.key} onClick={() => setStatusFilter(p.key)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${statusFilter === p.key ? "bg-foreground text-background shadow-sm" : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"}`}>{p.label}</button>)}
        </div>
        <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background text-xs font-semibold hover:opacity-90 transition-opacity shadow-sm shrink-0"><UserPlus size={12} />Add Guest</button>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden flex-1 flex flex-col min-h-0">
        <div className="grid grid-cols-[2.2fr_0.9fr_2fr_1.8fr] items-center px-4 py-2 border-b border-border bg-muted/40">
          {["Guest / Group", "Status", "Meal & Dietary", "Logistics"].map((h) => <span key={h} className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60">{h}</span>)}
        </div>
        {displayedGuests.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-12 gap-3">
            <Users size={32} className="text-muted-foreground/30" />
            <p className="text-muted-foreground font-medium text-sm">No guests match these filters.</p>
            <button
              onClick={() => { clearAllFilters(); setSearch(""); setStatusFilter("All") }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-indigo-500/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {displayedGuests.map((g, i) => (
              <motion.div key={`${g.id}-${statusFilter}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: i * 0.04 }} className="grid grid-cols-[2.2fr_0.9fr_2fr_1.8fr] items-start px-4 py-3 border-b border-border/50 last:border-0 hover:bg-muted/30 transition-colors group">
                <div className="flex items-start gap-2.5 min-w-0 pr-2">
                  <div className={`w-7 h-7 rounded-full ${g.color} flex items-center justify-center shrink-0 mt-0.5`}><span className="text-[9px] font-bold text-white tracking-tight">{g.initials}</span></div>
                  <div className="min-w-0">
                    <p className="text-[12px] font-bold text-foreground leading-snug truncate">{g.name}</p>
                    <p className="text-[10px] text-muted-foreground/70 leading-none mt-0.5 truncate">{g.group === "Solo" ? "Solo guest" : g.group}</p>
                    {g.accompanying.length > 0 && (
                      <div className="mt-1.5 flex flex-col gap-0.5">
                        {g.accompanying.map((a, ai) => (
                          <div key={ai} className="flex items-center gap-1 pl-2 border-l-2 border-border">
                            <span className="text-[10px] text-muted-foreground/60 leading-snug">└</span>
                            <span className="text-[10px] text-muted-foreground leading-snug font-medium truncate">{a.name}</span>
                            <span className="text-[9px] text-muted-foreground/50 shrink-0">({a.relation}{a.age !== "Adult" ? `, ${a.age}` : ""})</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="pt-0.5">
                  {statusBadge(g.status)}
                  {g.accompanying.length > 0 && <p className="text-[9px] text-muted-foreground/60 mt-1 leading-none tabular-nums font-medium">{1 + g.accompanying.length} guests</p>}
                </div>
                <div className="min-w-0 pr-2">
                  {g.status !== "Attending" ? <span className="text-[11px] text-muted-foreground/30 font-light">—</span> : (
                    <>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-semibold text-foreground leading-snug">{g.meal}</span>
                        {g.allergy && <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 leading-none shrink-0"><AlertCircle size={8} className="shrink-0" />{g.allergy}</span>}
                      </div>
                      {g.accompanying.length > 0 && (
                        <div className="mt-1.5 flex flex-col gap-0.5">
                          {g.accompanying.map((a, ai) => (
                            <div key={ai} className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] text-muted-foreground/50 leading-snug">└</span>
                              <span className="text-[10px] text-muted-foreground leading-snug font-medium">{a.meal}</span>
                              {a.allergy && <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-full text-[8px] font-bold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 leading-none shrink-0"><AlertCircle size={7} className="shrink-0" />{a.allergy}</span>}
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
                <div className="flex flex-col gap-1 pt-0.5">
                  {g.status !== "Attending" ? <span className="text-[11px] text-muted-foreground/30 font-light">—</span> : (
                    <>
                      <div className="flex items-center gap-1.5"><Building2 size={10} className="text-muted-foreground/50 shrink-0" /><span className="text-[10px] text-foreground/80 font-medium truncate leading-none">{g.hotel}</span></div>
                      <div className="flex items-center gap-1.5"><Bus size={10} className="text-muted-foreground/50 shrink-0" /><span className="text-[10px] text-foreground/80 font-medium leading-none">{g.shuttle}</span></div>
                    </>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}

// ─── Analytics data ──────────────────────────────────────────────────────────

// 30-day RSVP daily counts — sum = 143 (master confirmed count)
const VELOCITY_RAW = [1,0,2,1,3,2,5,3,8,5,9,6,11,6,11,7,10,6,9,5,7,4,5,3,4,2,3,2,2,1]

// Build chart data: daily + cumulative
const VELOCITY_CHART_DATA = VELOCITY_RAW.map((daily, i) => {
  const cumulative = VELOCITY_RAW.slice(0, i + 1).reduce((s, v) => s + v, 0)
  const daysAgo = VELOCITY_RAW.length - 1 - i
  const label = daysAgo === 0 ? "Today" : daysAgo === 7 ? "7d" : daysAgo === 14 ? "14d" : daysAgo === 21 ? "21d" : daysAgo === 29 ? "30d" : ""
  return { day: i, daily, cumulative, label, isRecent: i >= VELOCITY_RAW.length - 7 }
})

// Donut chart colours
const AGE_COLORS   = ["#6366f1", "#a5b4fc"]   // indigo-500 / indigo-300
const AFFIL_COLORS = ["#0ea5e9", "#f472b6"]   // sky-500 / pink-400

// ─── Custom Donut label ──────────────────────────────────────────────────────

// Recharts only injects cx/cy into the label prop renderer, not into child components.
// DonutCenter must be rendered via the `label` prop function on <Pie>, not as a JSX child.
function makeDonutCenter(value: string, label: string) {
  return function DonutCenterLabel({ viewBox }: { viewBox?: { cx: number; cy: number } }) {
    const cx = viewBox?.cx ?? 0
    const cy = viewBox?.cy ?? 0
    return (
      <g>
        <text x={cx} y={cy - 5} textAnchor="middle" dominantBaseline="middle" className="fill-foreground" style={{ fontSize: 14, fontWeight: 800, fontFamily: "inherit" }}>{value}</text>
        <text x={cx} y={cy + 10} textAnchor="middle" dominantBaseline="middle" style={{ fontSize: 8, fill: "currentColor", opacity: 0.5, fontFamily: "inherit" }}>{label}</text>
      </g>
    )
  }
}

// ─── Custom area chart tooltip ───────────────────────────────────────────────

function VelocityTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string | number }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl px-3 py-2 text-[10px]">
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: p.color }} />
          <span className="text-muted-foreground font-medium capitalize">{p.name}:</span>
          <span className="font-bold text-foreground">{p.value}</span>
        </div>
      ))}
    </div>
  )
}

// ─── Tab: Analytics ──────────────────────────────────────────────────────────

function TabAnalytics() {
  const containerVariants: Variants = { hidden: {}, visible: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } } }
  const itemVariants: Variants = { hidden: { opacity: 0, y: 18, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 340, damping: 26 } } }

  const meals = [
    { label: "Filet Mignon", count: 65, pct: Math.round((65/143)*100), gradient: "from-foreground/80 to-foreground" },
    { label: "Salmon",       count: 48, pct: Math.round((48/143)*100), gradient: "from-indigo-400 to-indigo-600" },
    { label: "Vegan",        count: 18, pct: Math.round((18/143)*100), gradient: "from-emerald-400 to-emerald-600" },
    { label: "Kids Menu",    count: 12, pct: Math.round((12/143)*100), gradient: "from-amber-400 to-amber-500" },
  ]

  const ageData   = [{ name: "Adults", value: 131 }, { name: "Children", value: 12 }]
  const affilData = [{ name: "Groom's Side", value: 75 }, { name: "Bride's Side", value: 68 }]

  const smartInsights = [
    { icon: Zap,         label: "Response Rate",    value: "95.3%",    sub: "143 / 150",     color: "text-emerald-500", badge: "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400", badgeText: "Excellent" },
    { icon: Clock,       label: "Avg Response Time", value: "4.2 days", sub: "from invitation", color: "text-indigo-400",  badge: null, badgeText: null },
    { icon: ShieldCheck, label: "RSVP Health",       value: "Excellent", sub: "No critical gaps", color: "text-emerald-500", badge: "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400", badgeText: "On track" },
  ]

  return (
    <motion.div key="analytics" variants={containerVariants} initial="hidden" animate="visible" exit={{ opacity: 0, y: -6, transition: { duration: 0.22 } }} className="flex flex-col gap-3 h-full overflow-y-auto">

      {/* ── Header ── */}
      <motion.div variants={itemVariants} className="flex items-center justify-between shrink-0">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/70">Event Analytics — Chapman Wedding</span>
        <span className="text-[10px] text-emerald-500 font-semibold">● Live</span>
      </motion.div>

      {/* ── Summary Cards ── */}
      <motion.div variants={itemVariants} className="grid grid-cols-3 gap-2 shrink-0">
        {[
          {
            title: "Pending RSVPs", value: "6",
            badge: { text: "⚠ Needs follow-up", color: "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400 animate-pulse" },
            sub: "Out of 150 invited · 1 Declined", trend: null,
          },
          { title: "Total Guests",  value: "143", badge: null, trendIcon: true, trendText: "+12 this week", trendColor: "text-indigo-400", sub: "131 Adults · 12 Children" },
          { title: "Accommodation", value: "57",  unit: "rooms", badge: null, trendIcon: true, trendText: "+5 this week", trendColor: "text-emerald-500", sub: "54 Shuttle pax · 2 Hotels" },
        ].map((c) => (
          <div key={c.title} className="rounded-xl bg-card border border-border p-3 flex flex-col gap-1.5 shadow-sm">
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70 leading-none">{c.title}</p>
            <div className="flex items-end gap-1.5 mt-0.5">
              <span className="text-2xl font-black tracking-tight text-foreground leading-none">{c.value}</span>
              {"unit" in c && c.unit && <span className="text-[10px] text-muted-foreground mb-0.5 font-medium">{c.unit}</span>}
            </div>
            {c.badge ? (
              <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full border text-[8px] font-bold leading-none tracking-wide ${c.badge.color}`}>{c.badge.text}</span>
            ) : (
              <div className="flex items-center gap-1">
                <svg width="10" height="10" viewBox="0 0 10 10" className={"trendColor" in c ? c.trendColor as string : "text-indigo-400"} style={{ color: "inherit" }}><polyline points="1,8 5,2 9,8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                <span className={`text-[9px] font-semibold ${"trendColor" in c ? c.trendColor as string : ""}`}>{"trendText" in c ? c.trendText as string : ""}</span>
              </div>
            )}
            <p className="text-[9px] text-muted-foreground/60 leading-none">{c.sub}</p>
          </div>
        ))}
      </motion.div>

      {/* ── Smart Insights Row ── */}
      <motion.div variants={itemVariants} className="rounded-xl bg-gradient-to-r from-indigo-500/5 via-slate-500/5 to-emerald-500/5 border border-indigo-200/50 dark:border-indigo-500/20 p-3 flex items-stretch gap-0 shrink-0 overflow-hidden">
        <div className="flex items-center gap-1.5 shrink-0 pr-3 mr-3 border-r border-border/60">
          <Zap className="h-3 w-3 text-indigo-500 shrink-0" />
          <span className="text-[9px] font-bold uppercase tracking-widest text-indigo-500/80">Smart Insights</span>
        </div>
        <div className="flex items-stretch gap-0 flex-1 min-w-0">
          {smartInsights.map((s, i) => {
            const Icon = s.icon
            return (
              <React.Fragment key={s.label}>
                {i > 0 && <div className="w-px bg-border/60 mx-3 shrink-0" />}
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-1">
                    <Icon className={`h-2.5 w-2.5 shrink-0 ${s.color}`} />
                    <span className="text-[8px] font-semibold uppercase tracking-wide text-muted-foreground/60">{s.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-extrabold text-foreground leading-none">{s.value}</span>
                    {s.badge && (
                      <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full border leading-none ${s.badge}`}>{s.badgeText}</span>
                    )}
                  </div>
                  <span className="text-[8px] text-muted-foreground/50 leading-none">{s.sub}</span>
                </div>
              </React.Fragment>
            )
          })}
        </div>
      </motion.div>

      {/* ── RSVP Velocity Area Chart ── */}
      <motion.div variants={itemVariants} className="rounded-xl bg-card border border-border p-3 shadow-sm shrink-0">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">RSVP Velocity</p>
            <p className="text-[9px] text-muted-foreground/60 mt-0.5">Daily confirmations + cumulative trend · last 30 days</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-4 rounded-sm bg-indigo-400/60 inline-block" />
              <span className="text-[8px] text-muted-foreground/70 font-medium">Last 7d</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-4 rounded-sm bg-slate-300/60 dark:bg-slate-600/60 inline-block" />
              <span className="text-[8px] text-muted-foreground/70 font-medium">Earlier</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-emerald-400 inline-block rounded-full" />
              <span className="text-[8px] text-muted-foreground/70 font-medium">Cumulative</span>
            </div>
          </div>
        </div>
        <div className="h-[100px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={VELOCITY_CHART_DATA} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
              <defs>
                <linearGradient id="gradRecent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gradOld" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#94a3b8" stopOpacity={0.30} />
                  <stop offset="95%" stopColor="#94a3b8" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gradCumul" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#34d399" stopOpacity={0.20} />
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0.00} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.06} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 8, fill: "currentColor", opacity: 0.45 }} tickLine={false} axisLine={false} interval={0} />
              <YAxis tick={{ fontSize: 8, fill: "currentColor", opacity: 0.45 }} tickLine={false} axisLine={false} />
              <RechartTooltip content={<VelocityTooltip />} />
              {/* Earlier period (first 23 days) area — muted */}
              <Area type="monotone" dataKey="daily" name="daily" stroke="#94a3b8" strokeWidth={1.5} fill="url(#gradOld)" dot={false} activeDot={{ r: 3, strokeWidth: 0, fill: "#94a3b8" }} />
              {/* Cumulative growth line */}
              <Area type="monotone" dataKey="cumulative" name="cumulative" stroke="#34d399" strokeWidth={1.8} strokeDasharray="4 3" fill="url(#gradCumul)" dot={false} activeDot={{ r: 3, strokeWidth: 0, fill: "#34d399" }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-between mt-0.5 px-0.5">
          <span className="text-[8px] text-muted-foreground/40">30 days ago</span>
          <span className="text-[8px] text-indigo-400 font-semibold">143 total confirmed</span>
          <span className="text-[8px] text-muted-foreground/40">Today</span>
        </div>
      </motion.div>

      {/* ── Meal Distribution ── */}
      <motion.div variants={itemVariants} className="rounded-xl bg-card border border-border p-3 shadow-sm shrink-0">
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">Meal Distribution</p>
          <span className="text-[9px] font-bold text-foreground tabular-nums">143 total</span>
        </div>
        <div className="flex flex-col gap-2.5">
          {meals.map((meal, i) => (
            <div key={meal.label} className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium text-foreground/80">{meal.label}</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold tabular-nums text-foreground">{meal.count}</span>
                  <span className="text-[9px] text-muted-foreground/60 tabular-nums">{meal.pct}%</span>
                </div>
              </div>
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <motion.div className={`h-full rounded-full bg-gradient-to-r ${meal.gradient}`} initial={{ width: 0 }} animate={{ width: `${meal.pct}%` }} transition={{ duration: 0.65, delay: 0.15 + i * 0.08, ease: [0.22, 1, 0.36, 1] }} />
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* ── Guest Composition Donut Charts ── */}
      <motion.div variants={itemVariants} className="rounded-xl bg-card border border-border p-3 shadow-sm shrink-0">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">Guest Composition</p>
          <span className="text-[9px] text-muted-foreground/50 font-medium">143 attending</span>
        </div>
        <div className="grid grid-cols-2 gap-4">

          {/* Chart A — Age */}
          <div className="flex flex-col items-center gap-2">
            <div className="h-[90px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={ageData} cx="50%" cy="50%" innerRadius={26} outerRadius={40} paddingAngle={3} dataKey="value" startAngle={90} endAngle={-270} stroke="none" label={makeDonutCenter("143", "guests")} labelLine={false}>
                      {ageData.map((_, idx) => <Cell key={idx} fill={AGE_COLORS[idx]} />)}
                    </Pie>
                    <RechartTooltip content={<VelocityTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-col gap-1 w-full">
              <p className="text-[9px] font-bold uppercase tracking-widest text-center text-muted-foreground/60 mb-0.5">Age Split</p>
              {ageData.map((d, idx) => (
                <div key={d.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: AGE_COLORS[idx] }} />
                    <span className="text-[9px] text-foreground/70 font-medium">{d.name}</span>
                  </div>
                  <span className="text-[9px] font-bold tabular-nums text-foreground">{d.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Chart B — Affiliation */}
          <div className="flex flex-col items-center gap-2">
            <div className="h-[90px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={affilData} cx="50%" cy="50%" innerRadius={26} outerRadius={40} paddingAngle={3} dataKey="value" startAngle={90} endAngle={-270} stroke="none" label={makeDonutCenter("2", "sides")} labelLine={false}>
                      {affilData.map((_, idx) => <Cell key={idx} fill={AFFIL_COLORS[idx]} />)}
                    </Pie>
                    <RechartTooltip content={<VelocityTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-col gap-1 w-full">
              <p className="text-[9px] font-bold uppercase tracking-widest text-center text-muted-foreground/60 mb-0.5">Affiliation</p>
              {affilData.map((d, idx) => (
                <div key={d.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: AFFIL_COLORS[idx] }} />
                    <span className="text-[9px] text-foreground/70 font-medium">{d.name}</span>
                  </div>
                  <span className="text-[9px] font-bold tabular-nums text-foreground">{d.value}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </motion.div>

    </motion.div>
  )
}

// ─── Tab: Hotels ─────────────────────────────────────────────────────────────

type RoomType = { total: number; booked: number }
type HotelData = {
  name: string
  blockLabel: string
  totalBooked: number
  totalRooms: number
  checkin: string
  cutoffDate: string
  cutoffDaysLeft: number
  barColor: string
  badge: { label: string; color: string }
  code: string
  inventory: Record<string, RoomType>
}

const MOCK_HOTELS: HotelData[] = [
  {
    name: "The Ritz-Carlton",
    blockLabel: "Ritz-Carlton Block (50 Rooms)",
    totalBooked: 45,
    totalRooms: 50,
    checkin: "Fri, Mar 13 · 14:00 Check-in",
    cutoffDate: "Mar 10",
    cutoffDaysLeft: 3,
    barColor: "bg-foreground/80",
    badge: { label: "90% booked", color: "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400" },
    code: "CHAPMAN26",
    inventory: {
      "King Bed":  { total: 20, booked: 18 },
      "Twin Bed":  { total: 20, booked: 17 },
      "Suite":     { total: 10, booked: 10 },
    },
  },
  {
    name: "Marriott Downtown",
    blockLabel: "Marriott Block (20 Rooms)",
    totalBooked: 12,
    totalRooms: 20,
    checkin: "Fri, Mar 13 · 14:00 Check-in",
    cutoffDate: "Mar 12",
    cutoffDaysLeft: 11,
    barColor: "bg-indigo-500",
    badge: { label: "60% booked", color: "bg-indigo-500/10 border-indigo-500/20 text-indigo-600 dark:text-indigo-400" },
    code: "CH-WED",
    inventory: {
      "King Bed":    { total: 8,  booked: 7 },
      "Twin Bed":    { total: 8,  booked: 4 },
      "Deluxe King": { total: 4,  booked: 1 },
    },
  },
]

function TabHotels() {
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const handleCopy = (code: string) => { navigator.clipboard.writeText(code).catch(() => {}); setCopiedCode(code); setTimeout(() => setCopiedCode(null), 1800) }
  const containerVariants: Variants = { hidden: {}, visible: { transition: { staggerChildren: 0.1, delayChildren: 0.04 } } }
  const itemVariants: Variants = { hidden: { opacity: 0, y: 16, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 340, damping: 26 } } }
  return (
    <motion.div key="hotels" variants={containerVariants} initial="hidden" animate="visible" exit={{ opacity: 0, y: -6, transition: { duration: 0.22 } }} className="flex flex-col gap-4 h-full overflow-y-auto">
      <motion.div variants={itemVariants} className="flex items-center justify-between shrink-0">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/70">Room Blocks</span>
        <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" /><span className="text-[10px] text-emerald-500 font-semibold">57 / 70 total rooms</span></div>
      </motion.div>
      <div className="flex flex-col gap-4">
        {MOCK_HOTELS.map((h, i) => {
          const pct = Math.round((h.totalBooked / h.totalRooms) * 100)
          return (
            <motion.div key={h.name} variants={itemVariants} whileHover={{ y: -2 }} className="group relative rounded-xl bg-card border border-border p-4 flex flex-col gap-4 shadow-sm hover:shadow-md hover:border-border/80 transition-all duration-200">
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="shrink-0 flex items-center justify-center w-9 h-9 rounded-lg bg-muted border border-border">
                    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" className="text-muted-foreground"><rect x="2" y="4" width="12" height="10" rx="1" stroke="currentColor" strokeWidth="1.2" fill="none"/><path d="M5 14V10h2v4M9 14V10h2v4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><path d="M2 7h12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><path d="M6 2h4v2H6z" stroke="currentColor" strokeWidth="1.2" fill="none"/></svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold tracking-tight text-foreground leading-snug truncate">{h.name}</p>
                    <p className="text-[10px] text-muted-foreground/60 mt-0.5 leading-none">{h.checkin}</p>
                    {h.cutoffDaysLeft <= 7 ? (
                      <span className="inline-flex items-center gap-1 mt-1 text-[9px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 leading-none">
                        <svg width="8" height="8" viewBox="0 0 8 8" fill="none" className="shrink-0"><path d="M4 1v3l2 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/><circle cx="4" cy="4" r="3.2" stroke="currentColor" strokeWidth="1.2"/></svg>
                        Cut-off: {h.cutoffDate} ({h.cutoffDaysLeft} days left)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 mt-1 text-[9px] font-medium px-2 py-0.5 rounded-full bg-muted border border-border/60 text-muted-foreground/60 leading-none">
                        Cut-off: {h.cutoffDate}
                      </span>
                    )}
                  </div>
                </div>
                <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${h.badge.color}`}>{h.badge.label}</span>
              </div>

              {/* Total progress */}
              <div className="flex flex-col gap-1.5">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black tabular-nums tracking-tight text-foreground leading-none">{h.totalBooked}</span>
                    <span className="text-[10px] text-muted-foreground font-medium">/ {h.totalRooms} rooms total</span>
                  </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <motion.div className={`h-full rounded-full ${h.barColor}`} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 280, damping: 30, delay: 0.18 + i * 0.12 }} />
                </div>
              </div>

              {/* Room inventory breakdown */}
              <div className="rounded-lg bg-muted/40 border border-border/60 p-3 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/60">Room Inventory</p>
                  <span className="text-[9px] font-semibold text-foreground/60 bg-background border border-border/70 rounded-full px-2 py-0.5 leading-none">{h.blockLabel}</span>
                </div>
                <div className="flex flex-col gap-2">
                {Object.entries(h.inventory).map(([roomType, data]) => {
                    const roomPct = Math.round((data.booked / data.total) * 100)
                    const soldOut = data.booked >= data.total
                    return (
                      <div key={roomType} className="group/row flex flex-col gap-1 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer rounded-md transition-colors px-2 -mx-2 py-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            <span className="text-[11px] font-medium text-foreground/80 truncate">{roomType}</span>
                            {soldOut && (
                              <span className="shrink-0 text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-400 leading-none">Sold Out</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[9px] font-medium text-muted-foreground/50 flex items-center gap-0.5 opacity-100 lg:opacity-0 lg:group-hover/row:opacity-100 group-hover/row:text-primary transition-all">View Guests <ArrowRight className="h-2.5 w-2.5 inline" /></span>
                            <span className="text-[10px] font-semibold tabular-nums text-foreground/70">{data.booked}/{data.total}</span>
                          </div>
                        </div>
                        <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
                          <motion.div
                            className={`h-full rounded-full transition-colors ${soldOut ? "bg-rose-500/70" : "bg-foreground/40"}`}
                            initial={{ width: 0 }}
                            animate={{ width: `${roomPct}%` }}
                            transition={{ type: "spring", stiffness: 280, damping: 30, delay: 0.3 + i * 0.12 }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-muted-foreground/60 font-mono tracking-wide">Block Code: {h.code}</span>
                  <button onClick={() => handleCopy(h.code)} className="cursor-pointer text-muted-foreground/50 hover:text-primary transition-colors duration-150" title="Copy block code">{copiedCode === h.code ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}</button>
                </div>
                <div className="flex items-center gap-2">
                  <button className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-muted border border-border text-[9px] font-semibold text-foreground/70 hover:bg-muted/80 hover:text-foreground transition-colors whitespace-nowrap">
                    View Rooming List
                  </button>
                  <button className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 text-primary text-[9px] font-semibold hover:bg-primary/20 transition-colors whitespace-nowrap">
                    <Download className="h-2.5 w-2.5 shrink-0" />Send List
                  </button>
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>
      <motion.div variants={itemVariants} className="rounded-xl bg-muted/40 border border-border px-4 py-2.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2"><svg width="13" height="13" viewBox="0 0 13 13" fill="none" className="text-muted-foreground/60 shrink-0"><circle cx="6.5" cy="6.5" r="5.5" stroke="currentColor" strokeWidth="1.2"/><path d="M6.5 4v3l2 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg><span className="text-[9px] text-muted-foreground/60 font-medium">Both hotels · Friday check-in</span></div>
        <button className="inline-flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg px-3 py-1.5 text-[10px] font-semibold transition-colors shadow-sm">
          <Download className="h-3 w-3 shrink-0" />
          Send Rooming Lists
        </button>
      </motion.div>
    </motion.div>
  )
}

// ─── Tab: Shuttles ───────────────────────────────────────────────────────────

type ManifestPassenger = {
  id: number
  name: string
  initials: string
  group: string
  count: number
  hotel: string
}

const ROUTE_MANIFESTS: Record<string, ManifestPassenger[]> = {
  A: [
    { id: 1,  name: "James Holt",        initials: "JH", group: "Holt Family",       count: 2, hotel: "Ritz-Carlton" },
    { id: 2,  name: "Tom Kowalski",       initials: "TK", group: "Kowalski Family",   count: 4, hotel: "Ritz-Carlton" },
    { id: 3,  name: "Ahmet Yılmaz",       initials: "AY", group: "Yılmaz Family",     count: 3, hotel: "Ritz-Carlton" },
    { id: 4,  name: "Felix Gruber",       initials: "FG", group: "Gruber Family",     count: 2, hotel: "Ritz-Carlton" },
    { id: 5,  name: "Marcus Tan",         initials: "MT", group: "Tan Family",        count: 3, hotel: "Ritz-Carlton" },
    { id: 6,  name: "Iris Quentin",       initials: "IQ", group: "Quentin Family",    count: 3, hotel: "Ritz-Carlton" },
      { id: 7,  name: "Chloe Thompson",     initials: "CT", group: "Thompson Family",   count: 1, hotel: "Ritz-Carlton" },
    { id: 8,  name: "Hana Sato",          initials: "HS", group: "Solo",              count: 1, hotel: "Ritz-Carlton" },
    { id: 9,  name: "Omar Khalid",        initials: "OK", group: "Khalid Family",     count: 3, hotel: "Ritz-Carlton" },
    { id: 10, name: "Zoe Adams",          initials: "ZA", group: "Adams Family",      count: 2, hotel: "Ritz-Carlton" },
    { id: 11, name: "Jack Murray",        initials: "JM", group: "Murray Family",     count: 2, hotel: "Ritz-Carlton" },
    { id: 12, name: "Freya Andersen",     initials: "FA", group: "Andersen Family",   count: 2, hotel: "Ritz-Carlton" },
    { id: 13, name: "Noah Fischer",       initials: "NF", group: "Solo",              count: 1, hotel: "Ritz-Carlton" },
    { id: 14, name: "Isabel Sousa",       initials: "IS", group: "Sousa Family",      count: 3, hotel: "Ritz-Carlton" },
  ],
  B: [
    { id: 1,  name: "Elena Rossi",        initials: "ER", group: "Solo",              count: 1, hotel: "Marriott" },
    { id: 2,  name: "Priya Sharma",       initials: "PS", group: "Sharma Group",      count: 3, hotel: "Marriott" },
    { id: 3,  name: "Robert Dalton",      initials: "RD", group: "Dalton Family",     count: 2, hotel: "Marriott" },
    { id: 4,  name: "Nina Petrov",        initials: "NP", group: "Solo",              count: 1, hotel: "Marriott" },
    { id: 5,  name: "Carlos Mendez",      initials: "CM", group: "Mendez Family",     count: 3, hotel: "Marriott" },
    { id: 6,  name: "Sarah Wilson",       initials: "SW", group: "Wilson Family",     count: 2, hotel: "Marriott" },
    { id: 7,  name: "Jake Lawson",        initials: "JL", group: "Solo",              count: 1, hotel: "Marriott" },
    { id: 8,  name: "Mia Fischer",        initials: "MF", group: "Fischer Group",     count: 3, hotel: "Marriott" },
    { id: 9,  name: "Victor Sorin",       initials: "VS", group: "Sorin Family",      count: 2, hotel: "Marriott" },
    { id: 10, name: "Ravi Nair",          initials: "RN", group: "Solo",              count: 1, hotel: "Marriott" },
    // Overflow passengers (indices 10+ in the array, total pax count exceeds 20)
    { id: 11, name: "Dana Popescu",       initials: "DP", group: "Popescu Family",    count: 3, hotel: "Marriott" },
  ],
}

// Compute cumulative pax count to find exactly which rows overflow
function getPassengerRows(routeId: string, capacity: number) {
  const manifest = ROUTE_MANIFESTS[routeId] ?? []
  let cumulative = 0
  return manifest.map((p) => {
    const start = cumulative
    cumulative += p.count
    return { ...p, cumStart: start, cumEnd: cumulative, isOverflow: cumulative > capacity }
  })
}

function ManifestModal({
  route,
  onClose,
}: {
  route: { id: string; from: string; to: string; departure: string; passengers: number; capacity: number }
  onClose: () => void
}) {
  const isOver = route.passengers > route.capacity
  const overflowCount = Math.max(0, route.passengers - route.capacity)
  const rows = getPassengerRows(route.id, route.capacity)

  return (
    <AnimatePresence>
      {/* Backdrop */}
      <motion.div
        key="manifest-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />
      {/* Modal */}
      <motion.div
        key="manifest-modal"
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-0 z-[101] flex items-center justify-center p-4 pointer-events-none"
      >
        <div
          className="pointer-events-auto w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden max-h-[85vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isOver ? "bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400" : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"}`}>
                <Bus size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">Route {route.id} Passenger Manifest</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{route.from} → {route.to} · Dep. {route.departure}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="ml-3 shrink-0 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <X size={13} className="text-slate-500" />
            </button>
          </div>

          {/* Over-capacity warning bar */}
          {isOver && (
            <div className="flex items-center gap-2.5 px-5 py-3 bg-rose-50 dark:bg-rose-500/10 border-b border-rose-200 dark:border-rose-500/20 shrink-0">
              <AlertCircle size={14} className="text-rose-500 shrink-0" />
              <span className="text-[11px] font-bold text-rose-700 dark:text-rose-400">
                ⚠️ {route.passengers}/{route.capacity} Passengers — {overflowCount} Guest{overflowCount > 1 ? "s" : ""} require immediate reassignment
              </span>
            </div>
          )}

          {/* Sub-header with counts */}
          <div className="flex items-center justify-between px-5 py-2.5 border-b border-slate-200/60 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-800/30 shrink-0">
            <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Passenger</span>
            <div className="flex items-center gap-3">
              <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Party</span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 w-16 text-right">Action</span>
            </div>
          </div>

          {/* Passenger list */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((p, idx) => {
              const isFirstOverflow = p.isOverflow && (idx === 0 || !rows[idx - 1].isOverflow)
              return (
                <React.Fragment key={p.id}>
                  {isFirstOverflow && (
                    <div className="flex items-center gap-2 px-5 py-2 bg-rose-100/80 dark:bg-rose-900/30 border-y border-rose-300 dark:border-rose-500/30">
                      <div className="flex-1 h-px bg-rose-300 dark:bg-rose-500/40" />
                      <span className="text-[9px] font-bold uppercase tracking-widest text-rose-600 dark:text-rose-400 shrink-0">⚠ Capacity Limit Reached ({route.capacity} pax)</span>
                      <div className="flex-1 h-px bg-rose-300 dark:bg-rose-500/40" />
                    </div>
                  )}
                  <div className={`flex items-center gap-3 px-5 py-3 transition-colors ${p.isOverflow ? "bg-rose-50 dark:bg-rose-900/20 border-l-2 border-l-rose-500" : "hover:bg-slate-50 dark:hover:bg-slate-800/40"}`}>
                    {/* Row number */}
                    <span className="shrink-0 w-5 text-center text-[9px] font-bold tabular-nums text-slate-300 dark:text-slate-600">{idx + 1}</span>
                    {/* Initials avatar */}
                    <div className={`shrink-0 flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold ${p.isOverflow ? "bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 ring-2 ring-rose-300 dark:ring-rose-500/40" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"}`}>
                      {p.initials}
                    </div>
                    {/* Name + group */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className={`text-[12px] font-semibold leading-snug truncate ${p.isOverflow ? "text-rose-700 dark:text-rose-300" : "text-slate-800 dark:text-slate-200"}`}>{p.name}</p>
                        {p.isOverflow && (
                          <span className="ml-1 shrink-0 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-600 bg-rose-100 dark:bg-rose-500/20 border border-rose-300 dark:border-rose-500/30 rounded-full leading-none">Overflow</span>
                        )}
                      </div>
                      <p className={`text-[10px] leading-none mt-0.5 truncate ${p.isOverflow ? "text-rose-400 dark:text-rose-500" : "text-slate-400 dark:text-slate-500"}`}>{p.group} · {p.hotel}</p>
                    </div>
                    {/* Party count */}
                    <span className={`shrink-0 text-[10px] font-bold tabular-nums w-6 text-center ${p.isOverflow ? "text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400"}`}>{p.count}</span>
                    {/* Reassign / Move button — always visible */}
                    <button className={`shrink-0 flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1.5 rounded-lg border transition-colors ${p.isOverflow ? "border-rose-400 dark:border-rose-500/50 bg-rose-600 text-white hover:bg-rose-700 shadow-sm" : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"}`}>
                      <ArrowRight size={10} className="shrink-0" />
                      {p.isOverflow ? "Reassign" : "Move"}
                    </button>
                  </div>
                </React.Fragment>
              )
            })}
          </div>

          {/* Modal footer */}
          <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between shrink-0">
            <span className="text-[10px] text-slate-400 dark:text-slate-500 tabular-nums font-medium">{route.passengers} / {route.capacity} seats filled</span>
            <div className="flex items-center gap-2">
              <button className="flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                <Download size={11} className="shrink-0" />
                Export
              </button>
              <button
                onClick={onClose}
                className="text-[11px] font-semibold px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-700 dark:hover:bg-white transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

function TabShuttles() {
  const [activeManifest, setActiveManifest] = useState<string | null>(null)

  const routes = [
      { id: "A", from: "Ritz-Carlton",      to: "Wedding Venue", departure: "18:30", passengers: 32, capacity: 50, status: "Departed" },
    { id: "B", from: "Marriott Downtown", to: "Wedding Venue", departure: "18:45", passengers: 22, capacity: 20, status: "Waiting"  },
  ]

  const activeRoute = activeManifest ? routes.find((r) => r.id === activeManifest) ?? null : null

  return (
    <>
      {activeRoute && <ManifestModal route={activeRoute} onClose={() => setActiveManifest(null)} />}
      <motion.div key="shuttles" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col gap-4 h-full">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/70">Shuttle Routes</span>
          <span className="text-[10px] text-muted-foreground/50 tabular-nums">54 pax total</span>
        </div>
        <div className="flex flex-col gap-3 flex-1">
          {routes.map((r, i) => {
            const rawPct   = Math.round((r.passengers / r.capacity) * 100)
            const isOver   = r.passengers > r.capacity
            const barPct   = Math.min(rawPct, 100)
            const isDeparted = r.status === "Departed"

            const statusBadge = isOver
              ? <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-400">Over Capacity</span>
              : isDeparted
                ? <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">Departed</span>
                : <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">Waiting</span>

            return (
              <motion.div key={r.id} initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.45, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }} className={`group relative bg-card border rounded-xl p-5 flex flex-col gap-3 hover:shadow-md transition-all cursor-default ${isOver ? "border-rose-400/40 hover:border-rose-400/60" : "border-border hover:border-border/80"}`}>

                {/* Over-capacity warning banner */}
                {isOver && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/20">
                    <AlertCircle size={13} className="text-rose-500 shrink-0" />
                    <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                      {r.passengers - r.capacity} guests over capacity — reassignment required
                    </span>
                  </div>
                )}

                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className={`mt-0.5 shrink-0 flex h-7 w-7 items-center justify-center rounded-lg ${isOver ? "bg-rose-500/15 text-rose-500" : "bg-muted text-muted-foreground"}`}>
                      <Bus size={14} />
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-xs font-bold tracking-tight text-foreground truncate">Route {r.id}: {r.from} → {r.to}</span>
                      <span className="text-[10px] text-muted-foreground/60">Departure · {r.departure}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {statusBadge}
                  </div>
                </div>

                {/* Progress */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground/70">{r.passengers} / {r.capacity} Passengers</span>
                    <span className={`text-[10px] tabular-nums font-bold ${isOver ? "text-rose-600 dark:text-rose-400" : "text-foreground/80 font-semibold"}`}>
                      {rawPct}% filled
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${isOver ? "bg-rose-500" : isDeparted ? "bg-foreground/80" : "bg-indigo-500"}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${barPct}%` }}
                      transition={{ duration: 0.75, delay: 0.2 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button
                    onClick={() => setActiveManifest(r.id)}
                    className="flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm py-1.5 px-3 rounded-md font-medium transition-colors"
                  >
                    <Users size={12} className="shrink-0" />
                    View Manifest
                  </button>
                  <button className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-primary bg-muted hover:bg-primary/10 border border-border hover:border-primary/20 rounded-md px-2.5 py-1.5 transition-colors">
                    <Download size={10} className="shrink-0" />
                    Download
                  </button>
                </div>

              </motion.div>
            )
          })}
        </div>
      </motion.div>
    </>
  )
}

// ─── Main Dashboard Page ─────────────────────────────────────────────────────

export default function InteractiveDemoPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("overview")
  const [selectedTable, setSelectedTable] = useState<STable | null>(null)
  const [seatingTables, setSeatingTables] = useState<STable[]>(INITIAL_SEATING_TABLES)
  const [unseatedGuests, setUnseatedGuests] = useState<SGuest[]>(INITIAL_UNSEATED)
  const [exportOpen, setExportOpen] = useState(false)
  const exportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!exportOpen) return
    function handleClickOutside(e: MouseEvent) {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) setExportOpen(false)
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [exportOpen])

  function removeFromTable(guestId: string, tableId: string) {
    // Resolve the guest from current state BEFORE any setState calls to avoid ghost state
    const removedGuest: SGuest | undefined = seatingTables
      .find((t) => t.id === tableId)
      ?.guests.find((g) => g.id === guestId)

    setSeatingTables((prev) =>
      prev.map((t) => t.id === tableId ? { ...t, guests: t.guests.filter((g) => g.id !== guestId) } : t)
    )
    setSelectedTable((prev) =>
      prev?.id === tableId ? { ...prev, guests: prev.guests.filter((g) => g.id !== guestId) } : prev
    )
    if (removedGuest) {
      setUnseatedGuests((prev) => {
        if (prev.some((g) => g.id === guestId)) return prev
        return [...prev, removedGuest]
      })
    }
  }

  return (
    <>
      <div className="relative h-screen overflow-hidden bg-background p-4 sm:p-8 flex flex-col items-center justify-center">
        {/* ── Hero bg — birebir landing page hero section ── */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/5" />
        {/* decorative rings */}
        <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full border border-foreground/5" />
        <div className="pointer-events-none absolute top-1/2 -translate-y-1/2 -left-40 h-80 w-80 rounded-full border border-foreground/5" />
        <div className="pointer-events-none absolute -bottom-28 left-1/2 -translate-x-1/2 h-[520px] w-[520px] rounded-full border border-foreground/5" />
        {/* radial glow blobs */}
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[800px] rounded-full bg-primary/6 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-primary/4 blur-2xl" />

        {/* ── Top navigation (outside the window) ── */}
        <div className="w-full max-w-[1400px] flex items-center mb-4">
            <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-foreground/50 hover:text-foreground transition-colors font-medium">
            <ArrowLeft size={15} />
            Back to Website
          </Link>
        </div>

        {/* ── Premium app window ── */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
          className="w-full max-w-[1400px] h-[85vh] bg-background rounded-xl shadow-2xl border border-border overflow-hidden flex flex-col relative"
        >

            {/* macOS Window chrome */}
            <div className="h-10 w-full bg-muted/50 border-b border-border flex items-center px-4 shrink-0">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full bg-[#FF5F56]" />
                <div className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                <div className="w-3 h-3 rounded-full bg-[#27C93F]" />
              </div>
              <div className="flex-1 flex items-center justify-center">
                <span className="text-[11px] font-medium text-muted-foreground/50 select-none">Chapman Wedding · Live Dashboard</span>
              </div>
              <ThemeToggle inline />
            </div>

          {/* ── Dashboard body ── */}
          <div className="flex flex-1 min-h-0 overflow-hidden">

            {/* Sidebar */}
            <aside className="w-52 shrink-0 border-r border-border bg-card flex flex-col overflow-y-auto">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60 px-4 pt-5 pb-3">Workspace</p>
              <nav className="flex flex-col gap-0.5 px-2 flex-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon, isActive = activeTab === item.tab
                  return (
                    <button key={item.label} onClick={() => setActiveTab(item.tab)} className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 w-full text-left ${isActive ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                      {item.label}
                    </button>
                  )
                })}
              </nav>
              {/* Event card */}
              <div className="m-3 rounded-xl border border-border bg-muted/40 p-3.5 shrink-0">
                <p className="text-[10px] font-medium text-muted-foreground/60 mb-1.5">Next Event</p>
                <p className="text-sm font-semibold text-foreground">Chapman Wedding</p>
                <p className="text-[11px] text-muted-foreground/60 mt-0.5">Mar 14 · 18:30</p>
              </div>
            </aside>

            {/* Main content */}
            <main className={`flex-1 flex flex-col min-w-0 overflow-hidden bg-background ${activeTab === "seating" && !selectedTable ? "overflow-visible" : ""}`}>
              {/* Header */}
              <div className="shrink-0 px-6 py-4 bg-card border-b border-border flex items-center justify-between">
                <div>
                  <h1 className="font-bold text-lg tracking-tight text-foreground">Chapman Wedding</h1>
                  <p className="text-sm text-muted-foreground mt-0.5">Mar 14, 2026 · Grand Ballroom</p>
                </div>
                  <div className="flex items-center gap-3">
                    <div className="relative z-[60]" ref={exportRef}>
                    <button onClick={() => setExportOpen((v) => !v)} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-foreground text-background text-sm font-semibold shadow-sm hover:opacity-90 transition-opacity">
                      <Download className="h-4 w-4" />
                      Export Reports
                      <ChevronDown className={`h-3.5 w-3.5 opacity-70 transition-transform duration-150 ${exportOpen ? "rotate-180" : ""}`} />
                    </button>
                    <AnimatePresence>
                      {exportOpen && (
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -4 }} transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }} className="absolute right-0 top-full mt-1 w-60 rounded-xl border border-border bg-card shadow-xl z-[100] overflow-hidden">
                          {[
                            { label: "Guest List (CSV)",                    icon: "📋" },
                            { label: "Catering & Kitchen Order (PDF)",       icon: "🍽️" },
                            { label: "Seating Chart (PDF)",                  icon: "🪑" },
                            { label: "Song Requests (CSV)",                  icon: "🎵" },
                            { label: "Hotel & Shuttle Manifest (PDF)",       icon: "🚌" },
                          ].map((item) => (
                            <div key={item.label} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground/80 hover:bg-muted transition-colors cursor-pointer border-b border-border/60 last:border-0">
                              <span>{item.icon}</span>{item.label}
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              {/* Tab content */}
              <div className={`flex-1 p-6 relative overflow-auto bg-muted/30 ${activeTab === "seating" && !selectedTable ? "overflow-visible" : ""}`}>
                <AnimatePresence mode="wait">
                    {activeTab === "overview"  && <TabOverview  key="overview"  onNavigate={setActiveTab} />}
                  {activeTab === "songs"     && <TabSongs     key="songs"     />}
                  {activeTab === "seating"   && <TabSeating   key="seating"   selectedTable={selectedTable} setSelectedTable={setSelectedTable} tables={seatingTables} setTables={setSeatingTables} unseated={unseatedGuests} setUnseated={setUnseatedGuests} />}
                  {activeTab === "guests"    && <TabGuests    key="guests"    />}
                  {activeTab === "hotels"    && <TabHotels    key="hotels"    />}
                  {activeTab === "shuttles"  && <TabShuttles  key="shuttles"  />}
                  {activeTab === "analytics" && <TabAnalytics key="analytics" />}
                </AnimatePresence>

                {/* Seating modal */}
                <AnimatePresence>
                  {selectedTable && (
                    <SeatingTableModal table={selectedTable} onClose={() => setSelectedTable(null)} onRemoveGuest={removeFromTable} />
                  )}
                </AnimatePresence>
              </div>
            </main>
          </div>
        </motion.div>
      </div>
    </>
  )
}

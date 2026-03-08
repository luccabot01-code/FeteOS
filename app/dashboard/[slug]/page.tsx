"use client"

import React, { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence, Variants } from "framer-motion"
import { createClient } from "@/lib/supabase/client"
import { useFeteData, feteKeys, deriveOverviewStats, deriveHotelStats } from "@/hooks/use-fete-data"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  LayoutDashboard,
  TrendingUp,
  X,
  Music2,
  Download,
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
  LogOut,
  PanelLeft,
  Plus,
  Settings,
  CreditCard,
  Lock,
  UserCheck,
  CalendarDays,
  Command,
  Users,
  Building2,
  MapPin,
  TableProperties,
  HelpCircle,
  Bug,
  Timer,
  Megaphone,
  Store,
  Wallet,
  MoreHorizontal,
  Pencil,
  Upload,
  Trash2,
  ChevronDown,
  ChevronUp,
  Crown,
  Globe,
    StickyNote,
    Baby,
    Phone,
    Mail,
    FileText,
    Table as TableIcon,
  } from "lucide-react"
import { GlobalCommandPalette } from "@/components/global-command-palette"
import { AddGuestModal } from "@/components/guests/add-guest-modal"
import { ImportWizard } from "@/components/guests/import-wizard"
import { GuestEditSheet, type EditableGuestRow } from "@/components/guests/guest-edit-sheet"
import { ExportModal } from "@/components/guests/export-modal"
import { ManageHotelsModal } from "@/components/hotels/manage-hotels-modal"
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core"
import { Skeleton } from "@/components/ui/skeleton"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuGroup,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"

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

// ─── Types ───────────────────────────────────────────────────────────────────

type TabKey = "overview" | "songs" | "seating" | "guests" | "hotels" | "shuttles" | "vendors" | "timeline" | "budget" | "broadcasts" | "analytics" | "rsvp-builder"


// ─── Nav Items ───────────────────────────────────────────────────────────────

const NAV_ITEMS: { icon: React.ElementType; label: string; tab: TabKey; pro?: boolean }[] = [
  { icon: LayoutDashboard, label: "Overview",    tab: "overview"    },
  { icon: Users,           label: "Guests",      tab: "guests"      },
  { icon: TableProperties, label: "Seating",     tab: "seating"     },
  { icon: Building2,       label: "Hotels",      tab: "hotels"      },
  { icon: MapPin,          label: "Shuttles",    tab: "shuttles"    },
  { icon: Store,           label: "Vendors",     tab: "vendors"     },
  { icon: Clock,           label: "Timeline",    tab: "timeline"    },
  { icon: Wallet,          label: "Budget",      tab: "budget"      },
  { icon: Music2,          label: "Songs",       tab: "songs"       },
  { icon: Megaphone,      label: "Broadcasts",  tab: "broadcasts",  pro: true },
  { icon: TrendingUp,    label: "Analytics",   tab: "analytics"   },
  { icon: Globe,         label: "RSVP Builder", tab: "rsvp-builder" },
]


const CRITICAL_ACTIONS: { iconBadge: React.ReactNode; title: string; description: string; urgency: string; action: string; tab: TabKey; isRed?: boolean }[] = [
  {
    iconBadge: <div className="flex items-center justify-center w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-500/10 text-amber-600 shrink-0"><Armchair size={16} /></div>,
    title: "Confirmed guests need table assignments",
    description: "Seating chart must be finalized for the venue",
    urgency: "high", action: "Resolve in Seating", tab: "seating",
  },
  {
    iconBadge: <div className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-500/10 text-indigo-600 shrink-0"><Building2 size={16} /></div>,
    title: "Ritz-Carlton block is 90% full",
    description: "Only 5 rooms remaining — guests may need an alternative",
    urgency: "high", action: "Manage Inventory", tab: "hotels",
  },
  {
    iconBadge: <div className="flex items-center justify-center w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-500/10 text-rose-600 shrink-0"><Bus size={16} /></div>,
    title: "Shuttle Route B is exceeding capacity",
    description: "22/20 passengers assigned — 2 guests over capacity",
    urgency: "medium", action: "Resolve Route B", tab: "shuttles", isRed: true,
  },
]


// ─── Tab: Overview ───────────────────────────────────────────────────────────

function MetricCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card/80 p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <Skeleton className="h-8 w-8 rounded-xl" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-2.5 w-20 rounded" />
        <Skeleton className="h-7 w-16 rounded" />
      </div>
      <Skeleton className="h-px w-full rounded-full" />
      <Skeleton className="h-2.5 w-32 rounded" />
    </div>
  )
}

function TabOverview({ onNavigate, slug }: { onNavigate: (tab: TabKey) => void; slug: string }) {
  const { data, isLoading: loading } = useFeteData(slug)
  const stats = data ? deriveOverviewStats(data) : null

  // Build live metrics once data arrives
  const liveMetrics = stats ? [
    {
      label: "RSVP Status",
      value: String(stats.attending),
      total: stats.maxGuests,
      filled: stats.attending,
      unit: `/ ${stats.maxGuests} Confirmed`,
      breakdown: `${stats.attending} Attending · ${stats.pending} Pending`,
      badge: null,
      trend: stats.pending > 0
        ? { text: `${stats.pending} Awaiting Response`, color: "text-amber-500" }
        : { text: "All responded", color: "text-emerald-500" },
      icon: Users,
      iconColor: "text-emerald-500",
      iconBg: "bg-emerald-500/10",
    },
      {
        label: "Meal Selections",
        value: String(stats.mealSelected),
        total: stats.attending,
        filled: stats.mealSelected,
        unit: `/ ${stats.attending} Locked`,
        breakdown: Object.entries(stats.mealCounts)
          .sort((a, b) => b[1] - a[1])
          .map(([name, count]) => `${count} ${name}`)
          .join(" · ") || "No selections yet",
        badge: null,
        trend: stats.mealSelected === stats.attending && stats.attending > 0
          ? { text: "All selected", color: "text-emerald-500" }
          : { text: `${stats.attending - stats.mealSelected} pending`, color: "text-amber-500" },
        icon: ChefHat,
        iconColor: "text-indigo-500",
        iconBg: "bg-indigo-500/10",
      },
    {
      label: "Seating Plan",
      value: String(stats.seatedAttending),
      total: stats.attending,
      filled: stats.seatedAttending,
      unit: `/ ${stats.attending} Seated`,
      breakdown: null,
      badge: stats.unseatedCount > 0
        ? { label: `${stats.unseatedCount} Guests Unseated`, color: "bg-amber-100 dark:bg-amber-500/10 border border-amber-300/60 dark:border-amber-500/30 text-amber-700 dark:text-amber-400" }
        : null,
      trend: null,
      icon: Armchair,
      iconColor: "text-amber-500",
      iconBg: "bg-amber-500/10",
    },
    {
      label: "Hotel Blocks",
      value: "57",
      total: 70,
      filled: 57,
      unit: "/ 70 Rooms",
      breakdown: "Ritz-Carlton & Marriott",
      badge: null,
      trend: { text: "2 Hotels", color: "text-muted-foreground/60" },
      icon: BedDouble,
      iconColor: "text-slate-500",
      iconBg: "bg-slate-500/10",
    },
    {
      label: "Shuttle Transport",
      value: "54",
      total: 70,
      filled: 54,
      unit: "Passengers",
      breakdown: null,
      badge: null,
      trend: { text: "2 Routes Planned", color: "text-blue-500" },
      icon: Bus,
      iconColor: "text-blue-500",
      iconBg: "bg-blue-500/10",
    },
    {
      label: "Declined RSVPs",
      value: String(stats.declined),
      total: stats.total,
      filled: stats.declined,
      unit: "Declined",
      breakdown: stats.declined > 0 ? `${stats.declined} won't be attending` : "No declines yet",
      badge: null,
      trend: { text: `${stats.pending} still pending`, color: stats.pending > 0 ? "text-rose-500" : "text-muted-foreground/50" },
      icon: Clock,
      iconColor: "text-rose-500",
      iconBg: "bg-rose-500/10",
    },
  ] : []

  return (
    <motion.div
      key="overview"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col gap-6"
    >
      {/* ── HEADER: Breadcrumb + Countdown ── */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0">
          <CalendarDays className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" strokeWidth={1.8} />
          {loading ? (
            <Skeleton className="h-3 w-64 rounded" />
          ) : (
              <span className="text-sm font-medium text-muted-foreground/70 truncate">
              {stats?.eventTitle ?? "Chapman Wedding"}
              <span className="mx-1.5 text-muted-foreground/30">•</span>
              {stats?.eventDate ?? "—"}
              <span className="mx-1.5 text-muted-foreground/30">•</span>
              {stats?.eventVenue ?? "Grand Ballroom"}
            </span>
          )}
        </div>
        {loading ? (
          <Skeleton className="h-7 w-24 rounded-full" />
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-400/30 shrink-0">
            <Timer className="h-3 w-3 text-amber-500 shrink-0" strokeWidth={2} />
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {stats?.daysLeft ?? 0} Days Left
            </span>
          </div>
        )}
      </div>

      {/* ── 3×2 METRICS GRID ── */}
      <div className="grid grid-cols-3 gap-4">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <MetricCardSkeleton key={i} />)
          : liveMetrics.map((m, i) => {
              const pct = Math.round((m.filled / (m.total || 1)) * 100)
              const Icon = m.icon
              return (
                <motion.div
                  key={m.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.05 }}
                  className="group rounded-2xl border border-border bg-card/80 backdrop-blur-sm p-5 flex flex-col gap-3 hover:-translate-y-0.5 hover:shadow-lg hover:border-border/80 transition-all duration-200 cursor-pointer"
                >
                  {/* Icon + Badge row */}
                  <div className="flex items-start justify-between">
                    <div className={`h-8 w-8 rounded-xl flex items-center justify-center ${m.iconBg}`}>
                      <Icon className={`h-4 w-4 ${m.iconColor}`} strokeWidth={1.8} />
                    </div>
                    {m.badge && (
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-full leading-none border ${m.badge.color}`}>
                        {m.badge.label}
                      </span>
                    )}
                  </div>

                  {/* Label + Number */}
                  <div className="flex flex-col gap-1">
                      <p className="text-xs font-semibold text-muted-foreground/55 uppercase tracking-widest leading-none">{m.label}</p>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold tracking-tight text-foreground leading-none tabular-nums">{m.value}</span>
                        <span className="text-xs text-muted-foreground/50 font-medium leading-none">{m.unit}</span>
                    </div>
                  </div>

                  {/* Thin monochrome progress bar */}
                  <div className="h-px w-full rounded-full bg-border overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-foreground/25"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(pct, 100)}%` }}
                      transition={{ duration: 0.7, delay: 0.1 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>

                  {/* Breakdown / Trend */}
                    {m.breakdown && (
                      <span className="text-xs text-muted-foreground/50 font-medium leading-none">{m.breakdown}</span>
                    )}
                    {m.trend && (
                      <span className={`text-xs font-semibold leading-none ${m.trend.color}`}>{m.trend.text}</span>
                    )}
                </motion.div>
              )
            })}
      </div>

      {/* ── CRITICAL ACTIONS (full width) ── */}
      <div className="rounded-2xl border border-border bg-card/80 backdrop-blur-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border/60 flex items-center justify-between bg-muted/10">
          <div className="flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-pulse" />
              <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/70">Critical Actions</span>
          </div>
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400">
            {CRITICAL_ACTIONS.length} urgent
          </span>
        </div>
        <div className="flex flex-col divide-y divide-border/40">
          {CRITICAL_ACTIONS.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.28, delay: i * 0.07 }}
              className="flex items-center gap-4 px-5 py-4 hover:bg-muted/20 transition-colors group"
            >
              {item.iconBadge}
              <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground/90 leading-snug">{item.title}</p>
                  <p className="text-xs text-muted-foreground/55 mt-0.5 leading-snug">{item.description}</p>
              </div>
              <button
                onClick={() => onNavigate(item.tab)}
                className={`shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all duration-200 ${
                  item.isRed
                    ? "border-rose-300/70 dark:border-rose-700/70 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white hover:border-rose-500 hover:shadow-[0_0_14px_rgba(244,63,94,0.35)]"
                    : "border-border bg-background/80 text-foreground/60 hover:bg-rose-50 dark:hover:bg-rose-900/20 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300/70 dark:hover:border-rose-700/70 hover:shadow-[0_0_14px_rgba(244,63,94,0.2)]"
                }`}
              >
                {item.action}
                <ArrowRight className="h-3 w-3 shrink-0" />
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

// ─── Tab: Songs ──────────────────────────────────────────────────────────────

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

type SongEntry = { rank: number; title: string; artist: string; requests: number; genre: string; status: SongStatus; moments: SongMoment[] }

function StatusPill({ status, onClick }: { status: SongStatus; onClick: () => void }) {
  const styles: Record<SongStatus, string> = {
    "must-play":   "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-bold",
    "approved":    "bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 font-semibold",
    "do-not-play": "bg-red-500/15 border-red-500/40 text-red-600 dark:text-red-400 font-bold",
  }
  const labels: Record<SongStatus, string> = {
    "must-play":   "🟢 Must Play",
    "approved":    "⚪ Approved",
    "do-not-play": "🔴 Do Not Play",
  }
  return (
    <button onClick={onClick} className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] border leading-none whitespace-nowrap transition-all hover:scale-105 active:scale-95 ${styles[status]}`}>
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
      <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] border border-dashed border-indigo-400/50 text-indigo-500 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors leading-none font-medium">
        + Moment
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, scale: 0.95, y: 4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 4 }} transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }} className="absolute left-0 top-[calc(100%+4px)] z-50 w-36 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl p-1.5 flex flex-col gap-0.5">
            {available.map((m) => (
              <button key={m} onClick={() => { onAdd(m); setOpen(false) }} className={`px-2.5 py-1.5 rounded-lg text-[10px] font-medium text-left transition-colors hover:bg-muted border border-transparent hover:border-border/60 ${MOMENT_STYLES[m]}`}>{m}</button>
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
    const lines = [
      "DJ BRIEF — CHAPMAN WEDDING", "================================", "",
      "★ MUST PLAY", ...mustPlay.map((s) => `  • ${s.title} – ${s.artist} (${s.requests} req)${s.moments.length ? " | " + s.moments.join(", ") : ""}`),
      "", "✓ APPROVED", ...approved.map((s) => `  • ${s.title} – ${s.artist} (${s.requests} req)${s.moments.length ? " | " + s.moments.join(", ") : ""}`),
      "", "✗ DO NOT PLAY (BLACKLIST)", ...blacklist.map((s) => `  • ${s.title} – ${s.artist}`),
      "", `Generated: ${new Date().toLocaleDateString("en-US", { dateStyle: "long" })}`,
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
      <div className="flex items-center justify-between shrink-0">
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/70">DJ Briefing — Chapman Wedding</span>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 leading-none">{mustPlayCount} Must Play</span>
            {blacklistCount > 0 && <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 leading-none">{blacklistCount} Blacklisted</span>}
          </div>
        </div>
        <button onClick={handleExportDJBrief} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background text-[10px] font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm shrink-0">
          <Download className="h-3 w-3" />Export DJ Brief
        </button>
      </div>
      <div className="rounded-xl border border-border bg-background/60 overflow-hidden flex-1 flex flex-col">
        <div className="grid grid-cols-[1.5rem_1fr_auto_auto] text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60 px-4 py-2 border-b border-border/60 bg-muted/30 gap-3">
          <span>#</span><span>Song / Artist</span><span className="text-center">Vibe / Moment</span><span className="text-center">Status</span>
        </div>
        <div className="flex-1 overflow-y-auto">
          {songs.map((s, i) => {
            const isDNP = s.status === "do-not-play"
            const guests = GUEST_REQUESTS[s.title] ?? []
            return (
              <motion.div key={s.title} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25, delay: i * 0.05 }} className={`grid grid-cols-[1.5rem_1fr_auto_auto] items-center px-4 py-2.5 text-xs border-b border-border/40 last:border-0 hover:bg-muted/30 transition-colors gap-3 ${isDNP ? "opacity-40" : ""}`}>
                <span className="text-muted-foreground/50 font-bold tabular-nums">{s.rank}</span>
                <div className="min-w-0">
                  <p className={`font-semibold text-foreground/90 truncate leading-snug transition-all ${isDNP ? "line-through decoration-red-500" : ""}`}>{s.title}</p>
                  <p className="text-[10px] text-muted-foreground/60 truncate">{s.artist}</p>
                  <div className="relative inline-flex items-center gap-1 mt-0.5 group/req">
                    <div className="h-1 rounded-full bg-primary/25" style={{ width: `${(s.requests / 8) * 32}px` }} />
                    <span className="text-[10px] font-bold tabular-nums text-muted-foreground/60 cursor-default" onMouseEnter={() => setTooltipSong(s.title)} onMouseLeave={() => setTooltipSong(null)}>{s.requests} req</span>
                    <AnimatePresence>
                      {tooltipSong === s.title && guests.length > 0 && (
                        <motion.div initial={{ opacity: 0, y: 4, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4, scale: 0.95 }} transition={{ duration: 0.14 }} className="absolute left-0 bottom-[calc(100%+4px)] z-50 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl p-2.5">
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
                <div className="flex flex-col items-end gap-1 min-w-[100px] max-w-[120px]">
                  <div className="flex flex-wrap gap-1 justify-end">
                    {s.moments.map((m) => <MomentBadge key={m} moment={m} onRemove={() => removeMoment(s.title, m)} />)}
                  </div>
                  {!isDNP && <MomentPicker current={s.moments} onAdd={(m) => addMoment(s.title, m)} />}
                </div>
                <div className="flex justify-end shrink-0"><StatusPill status={s.status} onClick={() => cycleStatus(s.title)} /></div>
              </motion.div>
            )
          })}
        </div>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <span className="text-[9px] text-muted-foreground/40 font-medium">Click status pill to cycle · Click moment tag to remove</span>
      </div>
    </motion.div>
  )
}

// ─── Seating — live Supabase types ───────────────────────────────────────────

type LiveTable = {
  id: string
  table_name: string
  capacity: number
  type: "round" | "rectangular"
  notes: string | null
}

type LiveGuest = {
  id: string
  full_name: string
  rsvp_status: string
  meal_choice: string | null
  dietary_tags: string[] | null
  table_id: string | null
  party_name?: string | null
  party_id: string
  relation: string | null
  is_primary: boolean
}

// A party group for the sidebar
type LiveParty = {
  party_id: string
  primary: LiveGuest
  members: LiveGuest[]
  table_id: string | null
}

// Meal → short label + color
function mealChip(meal: string | null | undefined) {
  if (!meal) return null
  const m = meal.toLowerCase()
  if (m.includes("filet") || m.includes("beef") || m.includes("steak"))
    return { label: "Beef", color: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-700/50" }
  if (m.includes("salmon") || m.includes("fish") || m.includes("seafood"))
    return { label: "Fish", color: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700/50" }
  if (m.includes("vegan"))
    return { label: "Vegan", color: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/50" }
  if (m.includes("chicken"))
    return { label: "Chicken", color: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-700/50" }
  if (m.includes("kids"))
    return { label: "Kids", color: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-700/50" }
  if (m.includes("veggie") || m.includes("vegetarian"))
    return { label: "Veggie", color: "bg-lime-100 dark:bg-lime-900/30 text-lime-700 dark:text-lime-300 border-lime-200 dark:border-lime-700/50" }
  return { label: meal.split(" ").slice(0, 2).join(" "), color: "bg-muted text-muted-foreground border-border" }
}

// ─── Seating visual helpers ───────────────────────────────────────────────────

function RoundTableSVG({ capacity, filled, isDropTarget }: { capacity: number; filled: number; isDropTarget: boolean }) {
  const S = 112
  const cx = S / 2, cy = S / 2
  const R = 34
  const SEAT_R = 7.5
  const seatOrbit = R + SEAT_R + 5
  const isFull = filled >= capacity
  const dropColor = "#6366f1"
  const tableFill = isDropTarget ? "rgba(99,102,241,0.15)" : isFull ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.08)"
  const tableStroke = isDropTarget ? dropColor : isFull ? "#d1d5db" : "#cbd5e1"

  const seats = Array.from({ length: capacity }, (_, i) => {
    const angle = (i / capacity) * 2 * Math.PI - Math.PI / 2
    return { sx: cx + seatOrbit * Math.cos(angle), sy: cy + seatOrbit * Math.sin(angle), seated: i < filled }
  })

  return (
    <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} fill="none" style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.12))" }}>
      <circle cx={cx + 1} cy={cy + 2} r={R} fill="rgba(0,0,0,0.08)" />
      <circle cx={cx} cy={cy} r={R} fill={tableFill} stroke={tableStroke} strokeWidth="1.8" className="transition-all duration-200" />
      <ellipse cx={cx - 8} cy={cy - 12} rx={16} ry={9} fill="rgba(255,255,255,0.14)" />
      {seats.map((s, i) => (
        <g key={i}>
          {s.seated && <circle cx={s.sx + 0.5} cy={s.sy + 1} r={SEAT_R} fill="rgba(0,0,0,0.10)" />}
          <circle cx={s.sx} cy={s.sy} r={SEAT_R}
            fill={s.seated ? (isDropTarget ? dropColor : "#64748b") : "transparent"}
            stroke={s.seated ? (isDropTarget ? dropColor : "#64748b") : tableStroke}
            strokeWidth="1.4" opacity={s.seated ? 1 : 0.4} className="transition-all duration-200" />
        </g>
      ))}
      {isDropTarget && (
        <>
          <circle cx={cx} cy={cy} r={R + 5} fill="none" stroke={dropColor} strokeWidth="2" strokeDasharray="5 4" opacity="0.7" />
          <circle cx={cx} cy={cy} r={R + 10} fill="none" stroke={dropColor} strokeWidth="1" strokeDasharray="3 6" opacity="0.35" />
        </>
      )}
    </svg>
  )
}

function RectTableSVG({ capacity, filled, isDropTarget }: { capacity: number; filled: number; isDropTarget: boolean }) {
  const W = 126, H = 84
  const TW = 68, TH = 30
  const TX = (W - TW) / 2, TY = (H - TH) / 2, TR = 7
  const isFull = filled >= capacity
  const dropColor = "#6366f1"
  const tableFill = isDropTarget ? "rgba(99,102,241,0.13)" : isFull ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.07)"
  const tableStroke = isDropTarget ? dropColor : isFull ? "#d1d5db" : "#cbd5e1"
  const SEAT_R = 7
  const topN = Math.ceil(capacity / 2), botN = Math.floor(capacity / 2)
  const seats: { cx: number; cy: number; idx: number }[] = []
  for (let i = 0; i < topN; i++) seats.push({ cx: TX + (TW / (topN + 1)) * (i + 1), cy: TY - SEAT_R - 5, idx: i })
  for (let i = 0; i < botN; i++) seats.push({ cx: TX + (TW / (botN + 1)) * (i + 1), cy: TY + TH + SEAT_R + 5, idx: topN + i })

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none" style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.12))" }}>
      <rect x={TX + 1} y={TY + 2} width={TW} height={TH} rx={TR} fill="rgba(0,0,0,0.07)" />
      <rect x={TX} y={TY} width={TW} height={TH} rx={TR} fill={tableFill} stroke={tableStroke} strokeWidth="1.8" className="transition-all duration-200" />
      <rect x={TX + 3} y={TY + 2} width={TW - 6} height={8} rx={4} fill="rgba(255,255,255,0.14)" />
      {seats.map((s) => {
        const seated = s.idx < filled
        return (
          <g key={s.idx}>
            {seated && <circle cx={s.cx + 0.5} cy={s.cy + 1} r={SEAT_R} fill="rgba(0,0,0,0.10)" />}
            <circle cx={s.cx} cy={s.cy} r={SEAT_R}
              fill={seated ? (isDropTarget ? dropColor : "#64748b") : "transparent"}
              stroke={seated ? (isDropTarget ? dropColor : "#64748b") : tableStroke}
              strokeWidth="1.4" opacity={seated ? 1 : 0.4} className="transition-all duration-200" />
          </g>
        )
      })}
      {isDropTarget && (
        <>
          <rect x={TX - 5} y={TY - 5} width={TW + 10} height={TH + 10} rx={TR + 4} fill="none" stroke={dropColor} strokeWidth="2" strokeDasharray="5 4" opacity="0.7" />
          <rect x={TX - 10} y={TY - 10} width={TW + 20} height={TH + 20} rx={TR + 8} fill="none" stroke={dropColor} strokeWidth="1" strokeDasharray="3 6" opacity="0.35" />
        </>
      )}
    </svg>
  )
}

function LiveTableModal({
  table, guests, onClose, onRemoveParty,
}: {
  table: LiveTable
  guests: LiveGuest[]
  onClose: () => void
  onRemoveParty: (partyId: string) => void
}) {
  const filled = guests.length
  const pct = table.capacity > 0 ? Math.min(filled / table.capacity, 1) : 0

  // Group guests into parties within this table
  const partyMap = new Map<string, LiveGuest[]>()
  guests.forEach(g => {
    const arr = partyMap.get(g.party_id) ?? []
    arr.push(g)
    partyMap.set(g.party_id, arr)
  })
  const parties = Array.from(partyMap.values())

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
        className="absolute inset-0 z-40 rounded-xl bg-black/10 backdrop-blur-[1px]" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 z-50 flex flex-col bg-card overflow-hidden rounded-xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/40 shrink-0">
          <div className="flex items-center gap-3">
            <div className="shrink-0 opacity-80 scale-[0.7] origin-left">
              {table.type === "round"
                ? <RoundTableSVG capacity={table.capacity} filled={filled} isDropTarget={false} />
                : <RectTableSVG  capacity={table.capacity} filled={filled} isDropTarget={false} />}
            </div>
            <div>
              <p className="text-xs font-bold tracking-tight">{table.table_name}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{filled}/{table.capacity} seats filled · {table.capacity - filled} available</p>
              <div className="w-24 h-0.5 rounded-full bg-border/50 overflow-hidden mt-1">
                <div className={`h-full rounded-full transition-all duration-500 ${filled >= table.capacity ? "bg-foreground/30" : "bg-foreground/60"}`} style={{ width: `${pct * 100}%` }} />
              </div>
            </div>
          </div>
          <button onClick={onClose} className="h-6 w-6 rounded-full flex items-center justify-center border border-border/60 bg-background/80 hover:bg-muted transition-colors">
            <X className="h-3 w-3 text-muted-foreground" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          {parties.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-xs text-muted-foreground/50">No guests at this table yet.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <AnimatePresence>
                {parties.map((partyMembers) => {
                  const leader = partyMembers.find(m => m.is_primary) ?? partyMembers[0]
                  const extras = partyMembers.filter(m => m.id !== leader.id)
                  const allTags = Array.from(new Set(partyMembers.flatMap(m => m.dietary_tags ?? [])))
                  return (
                    <motion.div key={leader.party_id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8, scale: 0.9 }} transition={{ duration: 0.16 }}
                      className="group rounded-xl border border-border/50 bg-background/70 hover:border-foreground/20 transition-all overflow-hidden">
                      <div className="flex items-start justify-between gap-2 px-3 py-2.5">
                        <div className="flex items-start gap-2 min-w-0 flex-1">
                          <div className="h-6 w-6 rounded-full bg-slate-100 dark:bg-slate-800 border border-border/60 flex items-center justify-center shrink-0 mt-0.5">
                            <span className="text-[8px] font-bold text-slate-500 dark:text-slate-400 tracking-tight">
                              {leader.full_name.split(" ").filter(Boolean).slice(0,2).map((n: string) => n[0].toUpperCase()).join("")}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-bold text-foreground/90 leading-snug truncate">{leader.full_name}</span>
                              {extras.length > 0 && (
                                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary leading-none shrink-0">+{extras.length}</span>
                              )}
                            </div>
                            {leader.meal_choice && (() => { const chip = mealChip(leader.meal_choice); return chip ? <span className={`text-[9px] px-1.5 py-px rounded border font-semibold ${chip.color} leading-none mt-0.5 inline-block`}>{chip.label}</span> : null })()}
                            {allTags.length > 0 && (
                              <div className="flex flex-wrap gap-0.5 mt-1">
                                {allTags.map(tag => (
                                  <span key={tag} className="text-[8px] px-1.5 py-px rounded-full bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-400/30 text-rose-600 dark:text-rose-400 font-semibold leading-none">{tag}</span>
                                ))}
                              </div>
                            )}
                            {extras.length > 0 && (
                              <div className="mt-1 space-y-0.5">
                                {extras.map(m => (
                                  <div key={m.id} className="flex items-center gap-1">
                                    <span className="text-muted-foreground/40 text-[9px]">└</span>
                                    <span className="text-[9px] text-muted-foreground/70 truncate">{m.full_name}</span>
                                    {m.meal_choice && (() => { const chip = mealChip(m.meal_choice); return chip ? <span className={`text-[8px] px-1 py-px rounded border font-semibold ${chip.color} leading-none shrink-0`}>{chip.label}</span> : null })()}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                        <button onClick={() => onRemoveParty(leader.party_id)}
                          className="h-5 w-5 rounded-full border border-border/40 bg-muted/60 flex items-center justify-center hover:border-red-400/60 hover:bg-red-500/10 transition-all shrink-0 mt-0.5">
                          <X className="h-2.5 w-2.5 text-slate-400 hover:text-red-500 transition-colors" />
                        </button>
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
        <div className="px-4 pb-3 pt-2 shrink-0">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/50">Occupancy</span>
            <span className="text-[9px] font-bold tabular-nums text-muted-foreground/60">{filled}/{table.capacity}</span>
          </div>
          <div className="h-1 w-full rounded-full bg-border/50 overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-500 ${filled >= table.capacity ? "bg-slate-400 dark:bg-slate-500" : "bg-foreground/50"}`} style={{ width: `${pct * 100}%` }} />
          </div>
          <p className="text-[9px] text-muted-foreground/40 mt-1 text-right">{table.capacity - filled} seats available</p>
        </div>
      </motion.div>
    </>
  )
}

// ─── dnd-kit: Droppable table wrapper ────────────────────────────────────────

function DroppableTable({
  table, guests, onSelect,
}: {
  table: LiveTable
  guests: LiveGuest[]
  onSelect: () => void
}) {
  const { isOver, setNodeRef } = useDroppable({ id: table.id })
  const filled = guests.length
  const full = filled >= table.capacity
  const pct = table.capacity > 0 ? Math.min(filled / table.capacity, 1) : 0

  return (
    <div
      ref={setNodeRef}
      onClick={onSelect}
      className={`flex flex-col items-center gap-1.5 select-none cursor-pointer rounded-2xl p-3 transition-all duration-200
        ${isOver
          ? "bg-primary/10 ring-2 ring-primary/60 shadow-[0_0_32px_rgba(99,102,241,0.45)] scale-105"
          : full ? "opacity-70 hover:opacity-90" : "hover:bg-foreground/5 hover:shadow-sm"}
      `}
      style={{ transform: isOver ? "scale(1.04)" : "scale(1)", transition: "transform 150ms ease, box-shadow 150ms ease" }}
    >
      <div className="relative">
        {table.type === "round"
          ? <RoundTableSVG capacity={table.capacity} filled={filled} isDropTarget={isOver} />
          : <RectTableSVG  capacity={table.capacity} filled={filled} isDropTarget={isOver} />
        }
        {isOver && (
          <div className="absolute inset-[-6px] rounded-2xl ring-2 ring-primary/30 animate-pulse pointer-events-none" />
        )}
      </div>
      <div className="flex flex-col items-center gap-0.5 max-w-[110px]">
        <span className="text-[10px] font-bold text-foreground/80 leading-tight text-center line-clamp-2">{table.table_name}</span>
        <span className={`text-[10px] tabular-nums leading-none font-semibold ${full ? "text-muted-foreground/50" : isOver ? "text-primary" : "text-muted-foreground/55"}`}>
          {filled}/{table.capacity}{full && <span className="ml-1 text-[9px] font-bold uppercase tracking-wide opacity-60"> full</span>}
        </span>
        <div className="w-12 h-0.5 rounded-full bg-border/50 overflow-hidden mt-0.5">
          <div
            className={`h-full rounded-full transition-all duration-300 ${full ? "bg-foreground/30" : isOver ? "bg-primary" : "bg-foreground/40"}`}
            style={{ width: `${pct * 100}%` }}
          />
        </div>
      </div>
    </div>
  )
}

// ─── dnd-kit: Draggable party card ───────────────────────────────────────────

function DraggablePartyCard({ party, isBeingDragged }: { party: LiveParty; isBeingDragged: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: party.party_id })

  const style: React.CSSProperties = {
    opacity: isDragging ? 0.35 : 1,
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    touchAction: "none",
  }

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
      <PartyCardContent party={party} isDragOverlay={false} />
    </div>
  )
}

// ─── The rich card content (shared between draggable + overlay) ───────────────

function PartyCardContent({ party, isDragOverlay }: { party: LiveParty; isDragOverlay: boolean }) {
  const extras = party.members.filter(m => m.id !== party.primary.id)

  // Collect unique meal chips across all party members
  const mealEntries = Array.from(
    new Map(
      party.members
        .map(m => mealChip(m.meal_choice))
        .filter((c): c is NonNullable<ReturnType<typeof mealChip>> => c !== null)
        .map(c => [c.label, c])
    ).values()
  )

  // All dietary tags across party
  const allTags = Array.from(new Set(party.members.flatMap(m => m.dietary_tags ?? [])))

  return (
    <div
      className={`flex flex-col gap-1.5 px-2.5 py-2.5 rounded-xl border border-border bg-card/95 shadow-sm select-none w-full backdrop-blur-sm
        ${isDragOverlay
          ? "ring-2 ring-primary/50 shadow-[0_20px_48px_rgba(0,0,0,0.35),0_4px_16px_rgba(99,102,241,0.25)] scale-105 border-primary/30"
          : "hover:border-foreground/20 hover:shadow-md transition-all duration-150 cursor-grab active:cursor-grabbing"
        }`}
    >
      {/* Primary guest + party size badge */}
      <div className="flex items-start justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <div className="h-6 w-6 rounded-full bg-slate-100 dark:bg-slate-800 border border-border/60 flex items-center justify-center shrink-0">
            <span className="text-[8px] font-bold text-slate-500 dark:text-slate-400 tracking-tight">
              {party.primary.full_name.split(" ").filter(Boolean).slice(0, 2).map((n: string) => n[0].toUpperCase()).join("")}
            </span>
          </div>
          <span className="text-[11px] font-bold text-foreground/90 leading-tight truncate">
            {party.primary.full_name}
          </span>
        </div>
        {extras.length > 0 && (
          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-primary/15 border border-primary/25 text-primary leading-none shrink-0 mt-0.5">
            +{extras.length}
          </span>
        )}
      </div>

        {/* Meal chips row */}
      {mealEntries.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {mealEntries.map(chip => (
            <span key={chip.label} className={`text-[8px] px-1.5 py-px rounded border font-semibold leading-none ${chip.color}`}>
              {chip.label}
            </span>
          ))}
        </div>
      )}

      {/* Dietary warning tags */}
      {allTags.length > 0 && (
        <div className="flex flex-wrap gap-0.5">
          {allTags.map(tag => (
            <span key={tag} className="text-[8px] px-1.5 py-px rounded-full bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-400/30 text-rose-600 dark:text-rose-400 font-semibold leading-none">
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Sub-members list */}
      {extras.length > 0 && (
        <div className="space-y-0.5 border-t border-border/40 pt-1 mt-0.5">
          {extras.slice(0, 3).map(m => (
            <div key={m.id} className="flex items-center gap-1">
              <span className="text-muted-foreground/35 text-[8px]">└</span>
              <span className="text-[9px] text-muted-foreground/65 truncate flex-1">{m.full_name}</span>
              {m.meal_choice && (() => {
                const chip = mealChip(m.meal_choice)
                return chip
                  ? <span className={`text-[7px] px-1 py-px rounded border font-semibold leading-none shrink-0 ${chip.color}`}>{chip.label}</span>
                  : null
              })()}
            </div>
          ))}
          {extras.length > 3 && (
            <span className="text-[8px] text-muted-foreground/40 pl-3">+{extras.length - 3} more</span>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Tab: Seating (dnd-kit powered) ──────────────────────────────────────────

function TabSeating({ slug }: { slug: string }) {
  const queryClient = useQueryClient()
  const { data: feteData, isLoading: loading } = useFeteData(slug)
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)
  const [activePartyId, setActivePartyId] = useState<string | null>(null)

  const supabase = createClient()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  // ── Derived from SSOT ──────────────────────────────────────────────────────
  const tables       = (feteData?.tables ?? []) as LiveTable[]
  const guests       = (feteData?.guests ?? []) as LiveGuest[]
  const attendingGuests = guests.filter(g => g.rsvp_status === "Attending")
  const seatedCount     = attendingGuests.filter(g => !!g.table_id).length
  const totalAttending  = attendingGuests.length
  const unseatedCount   = attendingGuests.filter(g => !g.table_id).length

  // Build party groups for unseated sidebar
  const unseatedParties: LiveParty[] = (() => {
    const partyMap = new Map<string, LiveGuest[]>()
    attendingGuests.filter(g => !g.table_id).forEach(g => {
      const arr = partyMap.get(g.party_id) ?? []
      arr.push(g)
      partyMap.set(g.party_id, arr)
    })
    return Array.from(partyMap.entries()).map(([party_id, members]) => {
      const primary = members.find(m => m.is_primary) ?? members[0]
      return { party_id, primary, members, table_id: null }
    })
  })()

  // The party currently being dragged (for DragOverlay rendering)
  const activeParty = unseatedParties.find(p => p.party_id === activePartyId) ?? null

  function getGuestsForTable(tableId: string) {
    return attendingGuests.filter(g => g.table_id === tableId)
  }

  // ── dnd-kit handlers ───────────────────────────────────────────────────────
  function handleDragStart(event: DragStartEvent) {
    setActivePartyId(event.active.id as string)
  }

  function handleDragOver(_event: DragOverEvent) {
    // isOver is handled per-table via useDroppable — nothing needed here
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActivePartyId(null)
    const tableId = event.over?.id as string | undefined
    if (!tableId || !activePartyId) return

    const party = unseatedParties.find(p => p.party_id === activePartyId)
    if (!party) return

    const target = tables.find(t => t.id === tableId)
    if (!target) return

    // Capacity check
    const currentCount = getGuestsForTable(tableId).filter(
      g => !party.members.some(m => m.id === g.id)
    ).length
    if (currentCount + party.members.length > target.capacity) {
      const { toast } = await import("sonner")
      toast.error(
        `"${target.table_name}" is too full for this party (${party.members.length} guests, ${target.capacity - currentCount} seats left)`
      )
      return
    }

    const ids = party.members.map(m => m.id)

    // Optimistic update on the SSOT cache
      queryClient.setQueryData(feteKeys.all(slug), (old: typeof feteData) => {
        if (!old) return old
        return { ...old, guests: old.guests.map(g => ids.includes(g.id) ? { ...g, table_id: tableId } : g) }
      })

      // Persist entire party at once
      const results = await Promise.all(
        ids.map(id => supabase.from("guests").update({ table_id: tableId }).eq("id", id))
      )
      const hasError = results.some(r => r.error)
      if (hasError) {
        toast.error("Seating sync failed")
        queryClient.invalidateQueries({ queryKey: feteKeys.all(slug) })
      }
  }

  // ── Remove entire party from a table ──────────────────────────────────────
  async function handleRemoveParty(partyId: string) {
    const ids = attendingGuests.filter(g => g.party_id === partyId).map(m => m.id)
      queryClient.setQueryData(feteKeys.all(slug), (old: typeof feteData) => {
        if (!old) return old
        return { ...old, guests: old.guests.map(g => ids.includes(g.id) ? { ...g, table_id: null } : g) }
      })
      const results = await Promise.all(ids.map(id => supabase.from("guests").update({ table_id: null }).eq("id", id)))
      const hasError = results.some(r => r.error)
      if (hasError) {
        toast.error("Unseating sync failed")
        queryClient.invalidateQueries({ queryKey: feteKeys.all(slug) })
      }
  }

  const selectedTable = tables.find(t => t.id === selectedTableId) ?? null

  if (loading) {
    return (
      <motion.div key="seating-load" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-3 h-full">
        <div className="h-4 w-32 bg-muted rounded animate-pulse" />
        <div className="flex gap-3 flex-1">
          <div className="flex-1 grid grid-cols-3 gap-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-36 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
          <div className="w-px bg-border/60" />
          <div className="w-[168px] flex flex-col gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <motion.div
        key="seating"
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col gap-2 h-full relative"
      >
        {/* Header */}
        <div className="flex items-center justify-between shrink-0">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/70">
            Seating Layout
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground/50 tabular-nums">
              {seatedCount}/{totalAttending} seated
            </span>
            {unseatedCount > 0 ? (
              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400">
                {unseatedCount} unseated
              </span>
            ) : totalAttending > 0 ? (
              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                All seated!
              </span>
            ) : null}
          </div>
        </div>

        {/* Body */}
        <div className="flex gap-2.5 flex-1 min-h-0 pb-4 relative">

          {/* ── Tables canvas ── */}
          <div className="flex-1 min-w-0 overflow-auto">
            {tables.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-center border-2 border-dashed border-border rounded-2xl p-8">
                <Users className="h-10 w-10 opacity-20" />
                <div>
                  <p className="font-medium text-sm">No tables yet</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">
                    Add tables in the Seating Chart panel to start organising
                  </p>
                </div>
              </div>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1 place-items-center py-10">
                {tables.map(t => (
                  <DroppableTable
                    key={t.id}
                    table={t}
                    guests={getGuestsForTable(t.id)}
                    onSelect={() => setSelectedTableId(t.id)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="w-px bg-border/60 shrink-0" />

          {/* ── Unseated sidebar ── */}
          <div className="w-[172px] shrink-0 flex flex-col gap-2">
            <div className="flex items-center justify-between shrink-0">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
                Unseated
              </span>
              <AnimatePresence mode="popLayout">
                <motion.span
                  key={unseatedCount}
                  initial={{ scale: 1.3, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-[10px] font-bold tabular-nums text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.5 rounded-full leading-none"
                >
                  {unseatedCount}
                </motion.span>
              </AnimatePresence>
            </div>

            <div className="flex flex-col gap-1.5 overflow-y-auto flex-1 pr-0.5">
              <AnimatePresence initial={false}>
                {unseatedParties.map(party => (
                  <motion.div
                    key={party.party_id}
                    initial={{ opacity: 0, x: 16, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 24, scale: 0.88, transition: { duration: 0.18 } }}
                    transition={{ duration: 0.22 }}
                    layout
                  >
                    <DraggablePartyCard
                      party={party}
                      isBeingDragged={activePartyId === party.party_id}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
              {unseatedParties.length === 0 && attendingGuests.length > 0 && (
                <motion.p
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="text-[10px] text-emerald-500 font-medium pt-1"
                >
                  All seated!
                </motion.p>
              )}
              {attendingGuests.length === 0 && (
                <p className="text-[10px] text-muted-foreground/40 italic pt-1">No attending guests</p>
              )}
            </div>

            <p className="text-[9px] text-muted-foreground/35 leading-snug shrink-0">
              Drag a card onto a table to seat them
            </p>
          </div>
        </div>

        {/* Table detail modal */}
        <AnimatePresence>
          {selectedTable && (
            <LiveTableModal
              table={selectedTable}
              guests={getGuestsForTable(selectedTable.id)}
              onClose={() => setSelectedTableId(null)}
              onRemoveParty={handleRemoveParty}
            />
          )}
        </AnimatePresence>
      </motion.div>

      {/* ── DragOverlay: renders into a portal at document.body (z-index: 9999) ── */}
      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.18,0.67,0.6,1.22)" }}>
        {activeParty && (
          <div style={{ width: 172, pointerEvents: "none" }}>
            <PartyCardContent party={activeParty} isDragOverlay={true} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

// ─── Guest mock data ──────────────────────────────────────────────────────────

// ─── Tab: Guests (live data) ──────────────────────────────────────────────────

const DIETARY_OPTIONS   = ["Peanut-Free", "Vegan", "Gluten-Free", "Dairy-Free"] as const
type DietaryFilter  = typeof DIETARY_OPTIONS[number]
type LogisticsFilter = string

// Avatar palette — deterministic from party_id first char
const AVATAR_PALETTE = [
  "bg-indigo-500","bg-rose-500","bg-slate-600","bg-violet-500",
  "bg-amber-600","bg-teal-500","bg-cyan-600","bg-pink-500",
  "bg-sky-600","bg-orange-500","bg-lime-600","bg-red-400",
]
function avatarColor(seed: string): string {
  let h = 0; for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) & 0xffffffff
  return AVATAR_PALETTE[Math.abs(h) % AVATAR_PALETTE.length]
}
function initials(name: string): string {
  return name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("")
}

// DB row type
type GuestRow = {
  id: string
  party_id: string
  event_id: string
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
}

// Grouped party type (used by the render)
type GuestParty = {
  party_id: string
  rsvp_status: "Attending" | "Pending" | "Declined"
  is_vip: boolean
  label: string | null
  primary: GuestRow
  dependents: GuestRow[]
}

function GuestRowSkeleton() {
  return (
    <div className="grid grid-cols-[2rem_2.2fr_0.9fr_2fr_1.8fr_2rem] items-start px-4 py-3 border-b border-border/50 gap-2">
      <Skeleton className="h-3.5 w-3.5 rounded mt-0.5" />
      <div className="flex items-start gap-2.5">
        <Skeleton className="h-7 w-7 rounded-full shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1.5 mt-1">
          <Skeleton className="h-3 w-28 rounded" />
          <Skeleton className="h-2.5 w-20 rounded" />
        </div>
      </div>
      <Skeleton className="h-5 w-16 rounded-full mt-0.5" />
      <Skeleton className="h-3 w-24 rounded mt-1" />
      <div className="flex flex-col gap-1.5 mt-1">
        <Skeleton className="h-2.5 w-20 rounded" />
        <Skeleton className="h-2.5 w-16 rounded" />
      </div>
      <div />
    </div>
  )
}

function TabGuests({ slug }: { slug: string }) {
  const queryClient = useQueryClient()
  const { data: feteData, isLoading: loading } = useFeteData(slug)
  const [search, setSearch]         = useState("")
  const [statusFilter, setStatusFilter] = useState<"All" | "Attending" | "Pending" | "Declined">("All")
  const [filterOpen, setFilterOpen] = useState(false)
  const [dietaryFilters,  setDietaryFilters]  = useState<Set<DietaryFilter>>(new Set())
  const [logisticsFilters, setLogisticsFilters] = useState<Set<LogisticsFilter>>(new Set())
  const [vipOnly, setVipOnly] = useState(false)
  const filterRef = useRef<HTMLDivElement>(null)
  const [expandedParties, setExpandedParties] = useState<Set<string>>(new Set())
  function toggleExpand(partyId: string) {
    setExpandedParties((prev) => {
      const next = new Set(prev)
      next.has(partyId) ? next.delete(partyId) : next.add(partyId)
      return next
    })
  }
  const totalActiveFilters = dietaryFilters.size + logisticsFilters.size + (vipOnly ? 1 : 0)

  // ── Sort state ────────────────────────────────────────────────────────────────
    const [sortKey, setSortKey] = useState<"name" | "status" | "size" | "rsvp_at" | null>(null)
    const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")
    function handleSort(key: "name" | "status" | "size" | "rsvp_at") {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    else { setSortKey(key); setSortDir("asc") }
  }

  // ── Bulk select state ─────────────────────────────────────────────────────────
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkStatusOpen, setBulkStatusOpen] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)

  // ── Data factory state ────────────────────────────────────────────────────────
  const [addGuestOpen, setAddGuestOpen] = useState(false)
  const [importOpen, setImportOpen]   = useState(false)
  const [editGuest, setEditGuest]     = useState<EditableGuestRow | null>(null)
  const [deleteGuest, setDeleteGuest] = useState<{ id: string; name: string; party_id: string } | null>(null)
  const [deleting, setDeleting]       = useState(false)
  const [exportMode, setExportMode]   = useState<"pdf" | "excel" | null>(null)
  const [exportDropOpen, setExportDropOpen] = useState(false)

  const eventId = feteData?.event?.id ?? ""

  // ── Derive dynamic logistics options from live data ────────────────────────
  const logisticsOptions = (() => {
    const rows = (feteData?.guests ?? []) as GuestRow[]
    const hotels   = Array.from(new Set(rows.map(g => g.hotel).filter(Boolean))) as string[]
    const shuttles = Array.from(new Set(rows.map(g => g.shuttle).filter(Boolean))) as string[]
    return [...hotels, ...shuttles]
  })()

  // ── Derive party groups from cached guests ─────────────────────────────────
  const parties: GuestParty[] = (() => {
    const rows = (feteData?.guests ?? []) as GuestRow[]
    const partyMap = new Map<string, GuestParty>()
    for (const row of rows) {
      if (!partyMap.has(row.party_id)) {
          partyMap.set(row.party_id, { party_id: row.party_id, rsvp_status: row.rsvp_status, is_vip: row.is_vip ?? false, label: row.party_label ?? null, primary: row, dependents: [] })
        }
        const entry = partyMap.get(row.party_id)!
        if (row.is_primary) { entry.primary = row; entry.rsvp_status = row.rsvp_status; entry.is_vip = row.is_vip ?? false; entry.label = row.party_label ?? null }
      else { entry.dependents.push(row) }
    }
    return Array.from(partyMap.values())
  })()

  // ── Refresh (invalidate TanStack cache — realtime handles it too) ──────────
  function refreshGuests() {
    queryClient.invalidateQueries({ queryKey: feteKeys.all(slug) })
  }

  // ── Handle Party Management Center save (bulk update + full invalidation) ──
  function handleGuestSaved(updatedMembers: EditableGuestRow[]) {
    // Optimistically apply all saved members to the SSOT cache
    if (updatedMembers.length > 0) {
      queryClient.setQueryData(feteKeys.all(slug), (old: typeof feteData) => {
        if (!old) return old
        const map = new Map(updatedMembers.map((m) => [m.id, m]))
        return {
          ...old,
          guests: old.guests.map((g) => map.has(g.id) ? { ...g, ...map.get(g.id) } : g),
        }
      })
    }
    // Always hard-invalidate to capture inserts/deletes the cache doesn't know about
    queryClient.invalidateQueries({ queryKey: feteKeys.all(slug) })
  }

  // ── Inline RSVP status toggle (optimistic + cloud sync) ───────────────────
    async function handleRsvpToggle(guestId: string, currentStatus: "Attending" | "Pending" | "Declined") {
      const cycle: Array<"Attending" | "Pending" | "Declined"> = ["Attending", "Pending", "Declined"]
      const next = cycle[(cycle.indexOf(currentStatus) + 1) % cycle.length]
      const rsvp_at = (next === "Attending" || next === "Declined") ? new Date().toISOString() : null

      // Optimistic update
      queryClient.setQueryData(feteKeys.all(slug), (old: typeof feteData) => {
        if (!old) return old
        return { ...old, guests: old.guests.map(g => g.id === guestId ? { ...g, rsvp_status: next, rsvp_at } : g) }
      })

      const supabase = createClient()
      const { error } = await supabase.from("guests").update({ rsvp_status: next, rsvp_at }).eq("id", guestId)
      if (error) {
        toast.error("RSVP update failed", { description: error.message })
        queryClient.invalidateQueries({ queryKey: feteKeys.all(slug) })
      }
    }

  // ── Delete guest (optimistic + sonner) ────────────────────────────────────
    async function handleDeleteConfirm() {
      if (!deleteGuest) return
      setDeleting(true)

      // Optimistic update — remove every member of the party
      queryClient.setQueryData(feteKeys.all(slug), (old: typeof feteData) => {
        if (!old) return old
        return { ...old, guests: old.guests.filter(g => g.party_id !== deleteGuest.party_id) }
      })

      const supabase = createClient()
      const { error } = await supabase.from("guests").delete().eq("party_id", deleteGuest.party_id)

      if (error) {
        toast.error("Failed to delete group", { description: error.message })
        queryClient.invalidateQueries({ queryKey: feteKeys.all(slug) })
      }

      setDeleting(false)
      setDeleteGuest(null)
    }

  // ── Filter logic ─────────────────────────────────────────────────────────────
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) setFilterOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  function toggleDietary(v: DietaryFilter)    { setDietaryFilters((p)  => { const s = new Set(p);  s.has(v) ? s.delete(v) : s.add(v); return s }) }
  function toggleLogistics(v: LogisticsFilter) { setLogisticsFilters((p) => { const s = new Set(p);  s.has(v) ? s.delete(v) : s.add(v); return s }) }
  function clearAllFilters() { setDietaryFilters(new Set()); setLogisticsFilters(new Set()); setVipOnly(false) }

  const displayedParties = parties.filter((p) => {
    if (statusFilter !== "All" && p.rsvp_status !== statusFilter) return false
    if (vipOnly && !p.is_vip) return false
    if (search !== "") {
      const q = search.toLowerCase()
      const matchPrimary = p.primary.full_name.toLowerCase().includes(q)
      const matchDep = p.dependents.some((d) => d.full_name.toLowerCase().includes(q))
      const matchVip = vipOnly && p.is_vip && "vip".includes(q)
      if (!matchPrimary && !matchDep && !matchVip) return false
    }
    if (dietaryFilters.size > 0) {
      const allTags = [
        ...(p.primary.dietary_tags ?? []),
        ...p.dependents.flatMap((d) => d.dietary_tags ?? []),
      ]
      const matches = Array.from(dietaryFilters).every((f) =>
        allTags.some((t) => t.toLowerCase().includes(f.toLowerCase().replace("-free", "").trim()) || t === f)
      )
      if (!matches) return false
    }
    if (logisticsFilters.size > 0) {
      const rows = (feteData?.guests ?? []) as GuestRow[]
      const hotelValues   = Array.from(new Set(rows.map(g => g.hotel).filter(Boolean))) as string[]
      const shuttleValues = Array.from(new Set(rows.map(g => g.shuttle).filter(Boolean))) as string[]
      const hotelFilters   = Array.from(logisticsFilters).filter((f) => hotelValues.includes(f))
      const shuttleFilters = Array.from(logisticsFilters).filter((f) => shuttleValues.includes(f))
      if (hotelFilters.length   > 0 && !hotelFilters.some((h)   => p.primary.hotel   === h)) return false
      if (shuttleFilters.length > 0 && !shuttleFilters.some((r) => p.primary.shuttle === r)) return false
    }
      return true
    }).sort((a, b) => {
      if (!sortKey) return 0
      const dir = sortDir === "asc" ? 1 : -1
        if (sortKey === "name")    return a.primary.full_name.localeCompare(b.primary.full_name) * dir
        if (sortKey === "status")  return a.rsvp_status.localeCompare(b.rsvp_status) * dir
        if (sortKey === "size")    return ((1 + a.dependents.length) - (1 + b.dependents.length)) * dir
        if (sortKey === "rsvp_at") {
          const ta = a.primary.rsvp_at ? new Date(a.primary.rsvp_at).getTime() : 0
          const tb = b.primary.rsvp_at ? new Date(b.primary.rsvp_at).getTime() : 0
          return (ta - tb) * dir
        }
      return 0
    })

    // ── Bulk select helpers ───────────────────────────────────────────────────────
    const allDisplayedIds = displayedParties.map((p) => p.party_id)
    const allSelected = allDisplayedIds.length > 0 && allDisplayedIds.every((id) => selectedIds.has(id))
    const someSelected = selectedIds.size > 0

    function toggleSelectAll() {
      if (allSelected) setSelectedIds(new Set())
      else setSelectedIds(new Set(allDisplayedIds))
    }
    function toggleSelect(partyId: string) {
      setSelectedIds((prev) => {
        const next = new Set(prev)
        next.has(partyId) ? next.delete(partyId) : next.add(partyId)
        return next
      })
    }

    async function handleBulkStatusChange(newStatus: "Attending" | "Pending" | "Declined") {
      const partyIds = Array.from(selectedIds)

      // Optimistic update — update every guest row belonging to selected parties
      queryClient.setQueryData(feteKeys.all(slug), (old: typeof feteData) => {
        if (!old) return old
        return { ...old, guests: old.guests.map((g) => partyIds.includes(g.party_id) ? { ...g, rsvp_status: newStatus } : g) }
      })
      setBulkStatusOpen(false)
      setSelectedIds(new Set())

      // One update per party_id so all members (primary + non-primary) are covered
      const supabase = createClient()
      const results = await Promise.all(
        partyIds.map((pid) =>
          supabase.from("guests").update({ rsvp_status: newStatus }).eq("party_id", pid)
        )
      )
      const hasError = results.some((r) => r.error)
      if (hasError) {
        toast.error("Bulk status update failed")
        queryClient.invalidateQueries({ queryKey: feteKeys.all(slug) })
      }
    }

    async function handleBulkDelete() {
      const ids = Array.from(selectedIds)
      setBulkDeleting(true)

      // Optimistic update
      queryClient.setQueryData(feteKeys.all(slug), (old: typeof feteData) => {
        if (!old) return old
        return { ...old, guests: old.guests.filter((g) => !ids.includes(g.party_id)) }
      })
      setSelectedIds(new Set())

      const supabase = createClient()
      const { error } = await supabase.from("guests").delete().in("party_id", ids)
      if (error) {
        toast.error("Bulk delete failed", { description: error.message })
        queryClient.invalidateQueries({ queryKey: feteKeys.all(slug) })
      }
      setBulkDeleting(false)
    }

      // ── Live counts (individual stomachs, not party groups) ───────────────────────
    function partyHeadcount(p: GuestParty): number { return 1 + p.dependents.length }
    const counts = {
      All:       parties.reduce((sum, p) => sum + partyHeadcount(p), 0),
      Attending: parties.filter((p) => p.rsvp_status === "Attending").reduce((sum, p) => sum + partyHeadcount(p), 0),
      Pending:   parties.filter((p) => p.rsvp_status === "Pending").reduce((sum, p) => sum + partyHeadcount(p), 0),
      Declined:  parties.filter((p) => p.rsvp_status === "Declined").reduce((sum, p) => sum + partyHeadcount(p), 0),
    }

    // ── Export guest list as CSV ─────────────────────────────────────────────────
    function handleExportGuests() {
      const rows = (feteData?.guests ?? []) as GuestRow[]
      if (rows.length === 0) { toast.error("No guests to export."); return }
      // Build a lookup: party_id → primary guest's full_name (for party_name fallback)
      const primaryNameByParty: Record<string, string> = {}
      rows.forEach((g) => { if (g.is_primary) primaryNameByParty[g.party_id] = g.full_name })
      const escape = (v: string) => `"${v.replace(/"/g, '""')}"`
        const headers = [
            "Full Name", "Role", "RSVP Status", "Meal Choice", "Dietary Restrictions",
            "Hotel", "Shuttle", "Phone", "Email", "Notes", "Side",
            "Child", "Age Group", "RSVP Date",
          ]
          const csvRows = rows.map((g) => [
            escape(g.full_name),
            escape(g.is_primary ? "Primary" : "Guest"),
            escape(g.rsvp_status),
            escape(g.meal_choice ?? ""),
            escape((g.dietary_tags ?? []).join("; ")),
            escape(g.hotel ?? ""),
            escape(g.shuttle ?? ""),
            escape(g.phone ?? ""),
            escape(g.email ?? ""),
            escape(g.notes ?? ""),
            escape(g.side ?? ""),
            escape(g.is_child ? "Yes" : "No"),
            escape(g.age_group ?? ""),
            escape(g.rsvp_at ? new Date(g.rsvp_at).toLocaleDateString("tr-TR") : ""),
          ].join(";"))
        const headerRow = headers.map((h) => `"${h}"`).join(";")
      const csv = "\uFEFF" + [headerRow, ...csvRows].join("\r\n")
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
      const link = document.createElement("a")
      link.href = URL.createObjectURL(blob)
        const now = new Date()
        const dateStr = now.toLocaleDateString("tr-TR").replace(/\./g, "-")
        const timeStr = now.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }).replace(":", "-")
        const eventTitle = feteData?.event?.title ?? slug
        link.download = `Guest-List.${eventTitle} (${dateStr} ${timeStr}).csv`
      link.style.display = "none"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }

    // ── Sub-renders ───────────────────────────────────────────────────────────────
  const statusBadge = (s: "Attending" | "Pending" | "Declined") => {
    if (s === "Attending") return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">Attending</span>
    if (s === "Pending")   return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">Pending</span>
    return                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400">Declined</span>
  }

  const dietaryPill = (tag: string) => (
    <span key={tag} className="bg-rose-50 text-rose-600 border border-rose-200 rounded-full text-[10px] px-2 py-0.5 ml-1 font-semibold leading-none shrink-0">{tag}</span>
  )

  const filterPills: { key: "All" | "Attending" | "Pending" | "Declined"; label: string }[] = [
    { key: "All",       label: loading ? "All" : `All (${counts.All})` },
    { key: "Attending", label: loading ? "Attending" : `Attending (${counts.Attending})` },
    { key: "Pending",   label: loading ? "Pending"   : `Pending (${counts.Pending})` },
    { key: "Declined",  label: loading ? "Declined"  : `Declined (${counts.Declined})` },
  ]

  return (
      <>
      <motion.div key="guests" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col h-full gap-3 min-h-0">

      {/* ── Toolbar ── */}
      <div className="flex items-center gap-2 flex-wrap shrink-0">
        <div className="relative w-40 shrink-0">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 pointer-events-none" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search guests…" className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all" />
        </div>
        <div className="relative shrink-0" ref={filterRef}>
          <button onClick={() => setFilterOpen((o) => !o)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border bg-background transition-colors ${totalActiveFilters > 0 ? "border-indigo-500/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/5" : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
            <SlidersHorizontal size={12} />{totalActiveFilters > 0 ? `Filter • ${totalActiveFilters}` : "Filter"}
          </button>
          <AnimatePresence>
            {filterOpen && (
              <motion.div initial={{ opacity: 0, y: 6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4, scale: 0.97 }} transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }} className="absolute left-0 top-[calc(100%+6px)] z-50 w-64 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-xl p-3 flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/60">Dietary</span>
                  <div className="flex flex-wrap gap-1">
                    {DIETARY_OPTIONS.map((opt) => {
                      const active = dietaryFilters.has(opt)
                      return <button key={opt} onClick={() => toggleDietary(opt)} className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors ${active ? "bg-indigo-500 border-indigo-500 text-white" : "bg-background border-border text-muted-foreground hover:border-indigo-400/60 hover:text-indigo-600 dark:hover:text-indigo-400"}`}>{opt}</button>
                    })}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/60">Logistics</span>
                  <div className="flex flex-wrap gap-1">
                    {logisticsOptions.length === 0 ? (
                      <span className="text-[10px] text-muted-foreground/40 italic">No hotels or routes yet</span>
                    ) : logisticsOptions.map((opt) => {
                      const active = logisticsFilters.has(opt)
                      return <button key={opt} onClick={() => toggleLogistics(opt)} className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors ${active ? "bg-indigo-500 border-indigo-500 text-white" : "bg-background border-border text-muted-foreground hover:border-indigo-400/60 hover:text-indigo-600 dark:hover:text-indigo-400"}`}>{opt}</button>
                    })}
                  </div>
                </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/60">Guest Type</span>
                    <button
                      onClick={() => setVipOnly((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors w-fit ${vipOnly ? "bg-amber-500 border-amber-500 text-white" : "bg-background border-border text-muted-foreground hover:border-amber-400/60 hover:text-amber-600 dark:hover:text-amber-400"}`}
                    >
                      <Crown className="h-3 w-3" />VIP Only
                    </button>
                  </div>
                  <div className="border-t border-border/60 pt-2">
                    <button onClick={() => { clearAllFilters(); setFilterOpen(false) }} className="w-full text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors py-0.5">Clear All</button>
                  </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
          <div className="flex items-center gap-1 flex-wrap flex-1">
            {filterPills.map((p) => <button key={p.key} onClick={() => setStatusFilter(p.key)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${statusFilter === p.key ? "bg-foreground text-background shadow-sm" : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"}`}>{p.label}</button>)}
            {!loading && (() => {
                const allGuests = (feteData?.guests ?? []) as GuestRow[]
                const infants  = allGuests.filter((g: GuestRow) => g.age_group === "infant").length
                const children = allGuests.filter((g: GuestRow) => g.age_group === "child").length
                const total = infants + children
                return total > 0 ? (
                  <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-muted text-muted-foreground flex items-center gap-1.5">
                    <Baby size={11} />
                    {infants > 0 && <span>0-3: {infants}</span>}
                    {infants > 0 && children > 0 && <span className="text-muted-foreground/40">·</span>}
                    {children > 0 && <span>3-12: {children}</span>}
                  </span>
                ) : null
              })()}
          </div>
              <div className="relative shrink-0">
                <button
                  onClick={() => setExportDropOpen(o => !o)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs font-semibold hover:bg-muted transition-colors shadow-sm"
                >
                  <Download size={12} />Export<ChevronDown size={11} className="ml-0.5 text-muted-foreground" />
                </button>
                <AnimatePresence>
                  {exportDropOpen && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setExportDropOpen(false)} />
                      <motion.div
                        initial={{ opacity: 0, y: 4, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.97 }}
                        transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute right-0 top-[calc(100%+6px)] z-40 w-52 rounded-xl border border-border bg-card/95 backdrop-blur-md shadow-xl p-1.5 flex flex-col gap-0.5"
                      >
                        <button
                          onClick={() => { setExportDropOpen(false); setExportMode("pdf") }}
                          className="flex items-start gap-2.5 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors text-left group"
                        >
                          <div className="h-7 w-7 rounded-lg bg-rose-500/10 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-rose-500/20 transition-colors">
                            <FileText size={13} className="text-rose-500" />
                          </div>
                          <div>
                              <p className="text-xs font-semibold text-foreground/90 leading-tight">PDF / Print</p>
                              <p className="text-[10px] text-muted-foreground/60 mt-0.5 leading-snug">A4 door list for staff</p>
                          </div>
                        </button>
                        <button
                          onClick={() => { setExportDropOpen(false); setExportMode("excel") }}
                          className="flex items-start gap-2.5 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors text-left group"
                        >
                          <div className="h-7 w-7 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-emerald-500/20 transition-colors">
                            <TableIcon size={13} className="text-emerald-600" />
                          </div>
                          <div>
                              <p className="text-xs font-semibold text-foreground/90 leading-tight">Excel (.xlsx)</p>
                              <p className="text-[10px] text-muted-foreground/60 mt-0.5 leading-snug">All columns, 3 sheets</p>
                          </div>
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            <button
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs font-semibold hover:bg-muted transition-colors shadow-sm shrink-0"
            >
              <Upload size={12} />Import
            </button>
          <button
            onClick={() => setAddGuestOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs font-semibold hover:bg-muted transition-colors shadow-sm shrink-0"
            >
              <UserPlus size={12} />Add Guest
          </button>
        </div>

        {/* ── Bulk Action Bar ── */}
        {someSelected && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-indigo-500/30 bg-indigo-500/5 text-xs font-medium text-foreground shrink-0">
            <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
              {selectedIds.size} {selectedIds.size === 1 ? "guest" : "guests"} selected
            </span>
            <span className="text-muted-foreground/40">—</span>
            <div className="relative">
              <button
                onClick={() => setBulkStatusOpen((o) => !o)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border bg-background hover:bg-muted transition-colors text-xs font-semibold"
              >
                Change Status <ChevronDown size={11} />
              </button>
              {bulkStatusOpen && (
                <div className="absolute left-0 top-[calc(100%+4px)] z-50 w-36 rounded-lg border border-border bg-card shadow-lg py-1">
                  {(["Attending", "Pending", "Declined"] as const).map((s) => (
                    <button key={s} onClick={() => handleBulkStatusChange(s)} className="w-full text-left px-3 py-1.5 text-xs hover:bg-muted transition-colors font-medium">{s}</button>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={handleBulkDelete}
              disabled={bulkDeleting}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-200 bg-background hover:bg-rose-50 hover:border-rose-400 transition-colors text-xs font-semibold text-rose-600 disabled:opacity-50"
            >
              {bulkDeleting && <span className="h-3 w-3 rounded-full border-2 border-rose-300 border-t-rose-500 animate-spin" />}
              <Trash2 size={11} /> Delete
            </button>
            <button onClick={() => setSelectedIds(new Set())} className="ml-auto text-muted-foreground hover:text-foreground transition-colors">
              <X size={13} />
            </button>
          </div>
        )}

          {/* ── Table ── */}
          <div className="rounded-xl border border-border bg-card overflow-hidden flex-1 flex flex-col min-h-0">
              <div className="grid grid-cols-[2rem_2.2fr_2fr_0.9fr_1.8fr_3.5rem] items-center px-4 py-3 border-b border-border bg-muted/40 gap-1">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => { if (el) el.indeterminate = !allSelected && someSelected }}
                  onChange={toggleSelectAll}
                  className="h-3.5 w-3.5 rounded border-border accent-indigo-500 cursor-pointer"
                />
                  {([
                    { label: "Guest / Group", key: "name" as const },
                    { label: "Meal & Dietary", key: null },
                    { label: "Status", key: "status" as const },
                    { label: "Logistics", key: null },
                    { label: "", key: null },
                  ] as { label: string; key: "name" | "status" | "size" | "rsvp_at" | null }[]).map((h, i) => (
                  h.key ? (
                    <button
                      key={i}
                      onClick={() => handleSort(h.key!)}
                      className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/60 hover:text-foreground transition-colors text-left"
                    >
                      {h.label}
                      <span className="flex flex-col gap-[1px]">
                        <ChevronUp size={8} className={sortKey === h.key && sortDir === "asc" ? "text-indigo-500" : "text-muted-foreground/30"} />
                        <ChevronDown size={8} className={sortKey === h.key && sortDir === "desc" ? "text-indigo-500" : "text-muted-foreground/30"} />
                      </span>
                    </button>
                  ) : (
                    <span key={i} className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/60">{h.label}</span>
                  )
                ))}
          </div>

        {loading ? (
          <div className="flex-1 overflow-y-auto">
            {Array.from({ length: 6 }).map((_, i) => <GuestRowSkeleton key={i} />)}
          </div>
        ) : displayedParties.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-12 gap-3">
            <Users size={32} className="text-muted-foreground/30" />
            <p className="text-muted-foreground font-medium text-sm">No guests match these filters.</p>
            <button onClick={() => { clearAllFilters(); setSearch(""); setStatusFilter("All") }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-indigo-500/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 transition-colors">Reset Filters</button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {displayedParties.map((party, i) => {
              const pr = party.primary
              const totalInParty = 1 + party.dependents.length
              const color = avatarColor(party.party_id)
              return (
                    <motion.div
                      key={`${party.party_id}-${statusFilter}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: i * 0.04 }}
                      className="grid grid-cols-[2rem_2.2fr_2fr_0.9fr_1.8fr_3.5rem] items-start px-4 py-4 border-b border-border/50 last:border-0 hover:bg-muted/30 transition-colors group"
                      >
                        {/* ── Checkbox ── */}
                        <div className="flex items-start pt-1">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(party.party_id)}
                            onChange={() => toggleSelect(party.party_id)}
                            className="h-3.5 w-3.5 rounded border-border accent-indigo-500 cursor-pointer"
                          />
                        </div>

                          {/* ── Col 1: Guest / Group ── */}
                          <div className="flex items-start gap-3 min-w-0 pr-2">
                            <div className="relative shrink-0 mt-0.5">
                              <div className={`w-9 h-9 rounded-full ${color} flex items-center justify-center`}>
                                <span className="text-[11px] font-bold text-white tracking-tight">{initials(pr.full_name)}</span>
                              </div>
                              {party.dependents.length > 0 && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); toggleExpand(party.party_id) }}
                                  className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-background border border-border flex items-center justify-center hover:bg-muted transition-colors"
                                  title={expandedParties.has(party.party_id) ? "Collapse party" : "Expand party"}
                                >
                                  <ChevronDown
                                    className={`h-2.5 w-2.5 text-muted-foreground transition-transform duration-200 ${expandedParties.has(party.party_id) ? "rotate-180" : ""}`}
                                  />
                                </button>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-sm font-bold text-foreground leading-snug truncate">{pr.full_name}</p>
                                {party.is_vip && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/15 border border-amber-400/40 text-amber-600 dark:text-amber-400 shrink-0 leading-none">
                                    <Crown className="h-2.5 w-2.5" />VIP
                                  </span>
                                )}
                                  {pr.notes && (
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <span className="shrink-0 cursor-default">
                                          <StickyNote className="h-3.5 w-3.5 text-amber-400" />
                                        </span>
                                      </TooltipTrigger>
                                      <TooltipContent side="top" className="max-w-[220px] text-xs whitespace-pre-wrap">
                                        {pr.notes}
                                      </TooltipContent>
                                    </Tooltip>
                                  )}
                                    {pr.is_child && (
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <span className="shrink-0 cursor-default">
                                            <Baby className="h-3.5 w-3.5 text-sky-400" />
                                          </span>
                                        </TooltipTrigger>
                                        <TooltipContent side="top" className="text-xs">Child guest</TooltipContent>
                                      </Tooltip>
                                    )}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                              {totalInParty === 1 ? (
                                  <span className="text-[11px] text-muted-foreground/60 leading-none font-medium">Solo Guest</span>
                                ) : (
                                  <button
                                    onClick={(e) => { e.stopPropagation(); toggleExpand(party.party_id) }}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 shrink-0 hover:bg-indigo-500/20 transition-colors"
                                  >
                                    <Users size={9} />Party of {totalInParty}
                                    <ChevronDown className={`h-2.5 w-2.5 transition-transform duration-200 ${expandedParties.has(party.party_id) ? "rotate-180" : ""}`} />
                                  </button>
                                )}
                              {pr.side && (
                                <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold border leading-none shrink-0 ${
                                  pr.side === "bride"  ? "bg-pink-50 dark:bg-pink-500/10 border-pink-200 dark:border-pink-500/30 text-pink-600 dark:text-pink-400" :
                                  pr.side === "groom"  ? "bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30 text-blue-600 dark:text-blue-400" :
                                                         "bg-muted border-border text-muted-foreground"
                                }`}>
                                  {pr.side === "bride" ? "Bride" : pr.side === "groom" ? "Groom" : "Mutual"}
                                </span>
                              )}
                              {pr.rsvp_at && (
                                <span className="text-[10px] text-muted-foreground/50 font-medium leading-none shrink-0">
                                  {new Date(pr.rsvp_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                </span>
                              )}
                               {pr.phone && (
                                  <Popover>
                                    <PopoverTrigger asChild onClick={e => e.stopPropagation()}>
                                      <button className="shrink-0 focus:outline-none">
                                        <Phone className="h-3 w-3 text-muted-foreground/50 hover:text-foreground transition-colors" />
                                      </button>
                                    </PopoverTrigger>
                                    <PopoverContent side="top" className="w-auto p-2 flex items-center gap-2" onClick={e => e.stopPropagation()}>
                                      <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                        <a href={`tel:${pr.phone}`} onClick={e => e.stopPropagation()} className="text-xs font-medium hover:underline whitespace-nowrap">{pr.phone}</a>
                                    </PopoverContent>
                                  </Popover>
                                )}
                                {pr.email && (
                                  <Popover>
                                    <PopoverTrigger asChild onClick={e => e.stopPropagation()}>
                                      <button className="shrink-0 focus:outline-none">
                                        <Mail className="h-3 w-3 text-muted-foreground/50 hover:text-foreground transition-colors" />
                                      </button>
                                    </PopoverTrigger>
                                    <PopoverContent side="top" className="w-auto p-2 flex items-center gap-2" onClick={e => e.stopPropagation()}>
                                      <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                        <a href={`mailto:${pr.email}`} onClick={e => e.stopPropagation()} className="text-xs font-medium hover:underline whitespace-nowrap">{pr.email}</a>
                                    </PopoverContent>
                                  </Popover>
                                )}
                            </div>
                              {party.dependents.length > 0 && expandedParties.has(party.party_id) && (
                                <div className="mt-2 flex flex-col gap-1">
                                  {party.dependents.map((dep) => (
                                    <div key={dep.id} className="flex items-center gap-1.5 pl-2.5 border-l-2 border-indigo-300/50 dark:border-indigo-500/30">
                                      <span className="text-[11px] text-muted-foreground/60 leading-snug">└</span>
                                      <span className="text-[11px] text-muted-foreground leading-snug font-medium truncate">{dep.full_name}</span>
                                      {dep.relation && (
                                        <span className="text-[10px] text-muted-foreground/50 shrink-0">({dep.relation})</span>
                                      )}
                                      {dep.is_child && <Baby className="h-3 w-3 text-sky-400 shrink-0" />}
                                    </div>
                                  ))}
                                </div>
                              )}
                          </div>
                        </div>

                      {/* ── Col 2: Meal & Dietary ── */}
                      <div className="min-w-0 pr-2">
                      {party.rsvp_status !== "Attending" ? (
                        <span className="text-xs text-muted-foreground/30 font-light">—</span>
                      ) : (
                        <>
                          {/* Primary meal */}
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="text-xs font-semibold text-foreground leading-snug">{pr.meal_choice ?? "—"}</span>
                            {(pr.dietary_tags ?? []).map((tag) => dietaryPill(tag))}
                          </div>
                              {/* Dependent meals */}
                              {party.dependents.length > 0 && expandedParties.has(party.party_id) && (
                              <div className="mt-2 flex flex-col gap-1">
                                {party.dependents.map((dep) => (
                                  <div key={dep.id} className="flex items-center gap-1 flex-wrap min-h-[1.375rem]">
                                    <span className="text-[11px] text-muted-foreground/50 leading-snug">└</span>
                                    <span className="text-[11px] text-muted-foreground leading-snug font-medium">{dep.meal_choice ?? <span className="italic text-muted-foreground/30">—</span>}</span>
                                    {(dep.dietary_tags ?? []).map((tag) => (
                                      <span key={tag} className="bg-rose-50 text-rose-600 border border-rose-200 rounded-full text-[10px] px-2 py-0.5 ml-1 font-semibold leading-none shrink-0">{tag}</span>
                                    ))}
                                  </div>
                                ))}
                              </div>
                            )}
                        </>
                      )}
                      </div>

                        {/* ── Col 3: Status ── */}
                        <div className="pt-0.5">
                          <button
                            onClick={() => handleRsvpToggle(pr.id, party.rsvp_status)}
                            title="Click to cycle RSVP status"
                            className="transition-all hover:scale-105 active:scale-95"
                          >
                            {statusBadge(party.rsvp_status)}
                          </button>
                        </div>

                        {/* ── Col 4: Logistics ── */}
                      <div className="flex flex-col gap-1.5 pt-0.5">
                        {party.rsvp_status !== "Attending" ? (
                          <span className="text-xs text-muted-foreground/30 font-light">—</span>
                        ) : (
                          <>
                            <div className="flex items-center gap-1.5">
                              <Building2 size={12} className="text-muted-foreground/50 shrink-0" />
                              <span className="text-[11px] text-foreground/80 font-medium truncate leading-none">{pr.hotel ?? "—"}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Bus size={12} className="text-muted-foreground/50 shrink-0" />
                              <span className="text-[11px] text-foreground/80 font-medium leading-none">{pr.shuttle ?? "—"}</span>
                            </div>
                          </>
                        )}
                      </div>

                      {/* ── Col 5: Actions ── */}
                      <div className="flex items-start justify-end gap-1.5 pt-0.5">
                          <button
                onClick={() => setEditGuest({
                  id: pr.id,
                  party_id: pr.party_id,
                  event_id: pr.event_id,
                  full_name: pr.full_name,
                  party_name: pr.party_name,
                  rsvp_status: pr.rsvp_status,
                  meal_choice: pr.meal_choice,
                  dietary_tags: pr.dietary_tags,
                  hotel: pr.hotel,
                  shuttle: pr.shuttle,
                  notes: pr.notes,
                  relation: pr.relation,
                  is_primary: pr.is_primary,
                  is_vip: party.is_vip,
                  phone: pr.phone,
                  email: pr.email,
                  rsvp_at: pr.rsvp_at,
                    is_child: pr.is_child,
                    side: pr.side,
                })}
                            className="h-7 w-7 rounded-md border border-border/50 bg-background flex items-center justify-center hover:bg-muted hover:border-foreground/30 transition-colors"
                            title="Edit guest"
                          >
                            <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                          </button>
                          <button
                            onClick={() => setDeleteGuest({ id: pr.id, name: pr.full_name, party_id: pr.party_id })}
                            className="h-7 w-7 rounded-md border border-rose-200 bg-background flex items-center justify-center hover:bg-rose-50 hover:border-rose-400 transition-colors"
                            title="Delete guest"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                        </button>
                      </div>
                  </motion.div>
              )
            })}
          </div>
        )}
        </div>

      {/* ── Data factory modals ── */}
      <AddGuestModal
        open={addGuestOpen}
        onOpenChange={setAddGuestOpen}
        eventId={eventId}
        onSuccess={refreshGuests}
      />
      <ImportWizard
        open={importOpen}
        onOpenChange={setImportOpen}
        eventId={eventId}
        onSuccess={refreshGuests}
      />
      <GuestEditSheet
        guest={editGuest}
          partyMembers={
            editGuest
              ? (() => {
                  const party = parties.find((p) =>
                    p.primary.id === editGuest.id ||
                    p.dependents.some((d) => d.id === editGuest.id)
                  )
                  const allInParty = party
                    ? [party.primary, ...party.dependents]
                    : []
                    return allInParty
                      .filter((m) => m.id !== editGuest.id)
                        .map((d) => ({
                          id: d.id,
                          party_id: d.party_id,
                          event_id: d.event_id,
                          full_name: d.full_name,
                          party_name: d.party_name,
                          rsvp_status: d.rsvp_status,
                          meal_choice: d.meal_choice,
                          dietary_tags: d.dietary_tags,
                          hotel: d.hotel,
                          shuttle: d.shuttle,
                          relation: d.relation,
                          is_primary: d.is_primary,
                          is_vip: d.is_vip ?? false,
                          notes: d.notes,
                          phone: d.phone,
                          email: d.email,
                          rsvp_at: d.rsvp_at,
                          is_child: d.is_child ?? false,
                          age_group: d.age_group ?? null,
                          side: d.side ?? null,
                        }))
                })()
              : []
          }
          onClose={() => setEditGuest(null)}
          onSaved={handleGuestSaved}
        />

        {/* ── Delete Confirmation Modal ── */}
        <AnimatePresence>
          {deleteGuest && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
              onClick={(e) => { if (e.target === e.currentTarget && !deleting) setDeleteGuest(null) }}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 8 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 8 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="bg-card border border-border rounded-2xl shadow-xl p-6 w-full max-w-sm mx-4"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-10 w-10 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
                    <Trash2 className="h-5 w-5 text-rose-500" />
                  </div>
                  <div>
                      <p className="text-sm font-semibold text-foreground">Delete Guest</p>
                      <p className="text-xs text-muted-foreground mt-0.5">This action cannot be undone.</p>
                    </div>
                  </div>
                  <p className="text-sm text-foreground/80 mb-6">
                    Are you sure you want to permanently delete <span className="font-semibold">{deleteGuest.name}</span>? Their meal preferences and all records will be removed.
                  </p>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => setDeleteGuest(null)}
                      disabled={deleting}
                      className="px-4 py-2 text-sm rounded-lg border border-border bg-background hover:bg-muted transition-colors disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDeleteConfirm}
                      disabled={deleting}
                      className="px-4 py-2 text-sm rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-medium transition-colors disabled:opacity-70 flex items-center gap-2"
                    >
                      {deleting && <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />}
                      Delete
                    </button>
                </div>
              </motion.div>
            </motion.div>
          )}
            </AnimatePresence>
          </motion.div>

          {/* ── Export Modal ── */}
          <ExportModal
            open={exportMode !== null}
            onClose={() => setExportMode(null)}
            mode={exportMode ?? "pdf"}
            guests={(feteData?.guests ?? []) as GuestRow[]}
            tables={(feteData?.tables ?? []).map((table) => ({ id: table.id, table_name: table.table_name }))}
            eventTitle={feteData?.event?.title ?? slug}
            eventDate={feteData?.event?.date ? new Date(feteData.event.date).toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" }) : undefined}
            eventLocation={feteData?.event?.location ?? undefined}
          />
        </>
      )
}

// ─── Analytics ────────────────────────────────────────────────────────────────

const VELOCITY_RAW = [1,0,2,1,3,2,5,3,8,5,9,6,11,6,11,7,10,6,9,5,7,4,5,3,4,2,3,2,2,1]
const VELOCITY_CHART_DATA = VELOCITY_RAW.map((daily, i) => {
  const cumulative = VELOCITY_RAW.slice(0, i + 1).reduce((s, v) => s + v, 0)
  const daysAgo = VELOCITY_RAW.length - 1 - i
  const label = daysAgo === 0 ? "Today" : daysAgo === 7 ? "7d" : daysAgo === 14 ? "14d" : daysAgo === 21 ? "21d" : daysAgo === 29 ? "30d" : ""
  return { day: i, daily, cumulative, label, isRecent: i >= VELOCITY_RAW.length - 7 }
})
const AGE_COLORS   = ["#6366f1", "#a5b4fc"]
const AFFIL_COLORS = ["#0ea5e9", "#f472b6"]

function makeDonutCenter(value: string, label: string) {
  return function DonutCenterLabel({ viewBox }: { viewBox?: { cx: number; cy: number } }) {
    const cx = viewBox?.cx ?? 0, cy = viewBox?.cy ?? 0
    return (
      <g>
        <text x={cx} y={cy - 5} textAnchor="middle" dominantBaseline="middle" className="fill-foreground" style={{ fontSize: 14, fontWeight: 800, fontFamily: "inherit" }}>{value}</text>
        <text x={cx} y={cy + 10} textAnchor="middle" dominantBaseline="middle" style={{ fontSize: 8, fill: "currentColor", opacity: 0.5, fontFamily: "inherit" }}>{label}</text>
      </g>
    )
  }
}

function VelocityTooltip({ active, payload }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string | number }) {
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
    { icon: Zap,         label: "Response Rate",     value: "95.3%",    sub: "143 / 150",      color: "text-emerald-500", badge: "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400", badgeText: "Excellent" },
    { icon: Clock,       label: "Avg Response Time", value: "4.2 days", sub: "from invitation", color: "text-indigo-400",  badge: null, badgeText: null },
    { icon: ShieldCheck, label: "RSVP Health",        value: "Excellent", sub: "No critical gaps", color: "text-emerald-500", badge: "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400", badgeText: "On track" },
  ]

  return (
    <motion.div key="analytics" variants={containerVariants} initial="hidden" animate="visible" exit={{ opacity: 0, y: -6, transition: { duration: 0.22 } }} className="flex flex-col gap-3 h-full overflow-y-auto">
      <motion.div variants={itemVariants} className="flex items-center justify-between shrink-0">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/70">Event Analytics — Chapman Wedding</span>
        <span className="text-[10px] text-emerald-500 font-semibold">● Live</span>
      </motion.div>
      <motion.div variants={itemVariants} className="grid grid-cols-3 gap-2 shrink-0">
        {[
          { title: "Pending RSVPs", value: "6",  badge: { text: "⚠ Needs follow-up", color: "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400 animate-pulse" }, sub: "Out of 150 invited · 1 Declined", trend: null },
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
                    {s.badge && <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full border leading-none ${s.badge}`}>{s.badgeText}</span>}
                  </div>
                  <span className="text-[8px] text-muted-foreground/50 leading-none">{s.sub}</span>
                </div>
              </React.Fragment>
            )
          })}
        </div>
      </motion.div>
      <motion.div variants={itemVariants} className="rounded-xl bg-card border border-border p-3 shadow-sm shrink-0">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">RSVP Velocity</p>
            <p className="text-[9px] text-muted-foreground/60 mt-0.5">Daily confirmations + cumulative trend · last 30 days</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-sm bg-indigo-400/60 inline-block" /><span className="text-[8px] text-muted-foreground/70 font-medium">Last 7d</span></div>
            <div className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-sm bg-slate-300/60 dark:bg-slate-600/60 inline-block" /><span className="text-[8px] text-muted-foreground/70 font-medium">Earlier</span></div>
            <div className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-emerald-400 inline-block rounded-full" /><span className="text-[8px] text-muted-foreground/70 font-medium">Cumulative</span></div>
          </div>
        </div>
        <div className="h-[100px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={VELOCITY_CHART_DATA} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
              <defs>
                <linearGradient id="gradRecent" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.45} /><stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} /></linearGradient>
                <linearGradient id="gradOld" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#94a3b8" stopOpacity={0.30} /><stop offset="95%" stopColor="#94a3b8" stopOpacity={0.02} /></linearGradient>
                <linearGradient id="gradCumul" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#34d399" stopOpacity={0.20} /><stop offset="95%" stopColor="#34d399" stopOpacity={0.00} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.06} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 8, fill: "currentColor", opacity: 0.45 }} tickLine={false} axisLine={false} interval={0} />
              <YAxis tick={{ fontSize: 8, fill: "currentColor", opacity: 0.45 }} tickLine={false} axisLine={false} />
              <RechartTooltip content={<VelocityTooltip />} />
              <Area type="monotone" dataKey="daily" name="daily" stroke="#94a3b8" strokeWidth={1.5} fill="url(#gradOld)" dot={false} activeDot={{ r: 3, strokeWidth: 0, fill: "#94a3b8" }} />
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
                <div className="flex items-center gap-1.5"><span className="text-[10px] font-bold tabular-nums text-foreground">{meal.count}</span><span className="text-[9px] text-muted-foreground/60 tabular-nums">{meal.pct}%</span></div>
              </div>
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <motion.div className={`h-full rounded-full bg-gradient-to-r ${meal.gradient}`} initial={{ width: 0 }} animate={{ width: `${meal.pct}%` }} transition={{ duration: 0.65, delay: 0.15 + i * 0.08, ease: [0.22, 1, 0.36, 1] }} />
              </div>
            </div>
          ))}
        </div>
      </motion.div>
      <motion.div variants={itemVariants} className="rounded-xl bg-card border border-border p-3 shadow-sm shrink-0">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">Guest Composition</p>
          <span className="text-[9px] text-muted-foreground/50 font-medium">143 attending</span>
        </div>
        <div className="grid grid-cols-2 gap-4">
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
                  <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: AGE_COLORS[idx] }} /><span className="text-[9px] text-foreground/70 font-medium">{d.name}</span></div>
                  <span className="text-[9px] font-bold tabular-nums text-foreground">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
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
                  <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: AFFIL_COLORS[idx] }} /><span className="text-[9px] text-foreground/70 font-medium">{d.name}</span></div>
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

// ─── Tab: RSVP Builder ───────────────────────────────────────────────────────

function TabRsvpBuilder() {
  return (
    <motion.div
      key="rsvp-builder"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center justify-center h-full gap-6 text-center"
    >
      <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20">
        <Globe className="h-8 w-8 text-primary" strokeWidth={1.5} />
      </div>
      <div className="flex flex-col gap-2 max-w-sm">
        <h2 className="text-xl font-bold tracking-tight text-foreground">RSVP Builder</h2>
        <p className="text-sm text-muted-foreground/70 leading-relaxed">
          Design and publish a beautiful RSVP page for your guests. Collect responses, meal choices, and more — all in one place.
        </p>
      </div>
      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted border border-border text-xs font-semibold text-muted-foreground/60">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
        Coming Soon
      </div>
    </motion.div>
  )
}

// ─── Hotels ───────────────────────────────────────────────────────────────────

type RoomType = { total: number; booked: number }
type HotelData = { name: string; blockLabel: string; totalBooked: number; totalRooms: number; checkin: string; cutoffDate: string; cutoffDaysLeft: number; barColor: string; badge: { label: string; color: string }; code: string; inventory: Record<string, RoomType> }

const MOCK_HOTELS: HotelData[] = [
  { name: "The Ritz-Carlton", blockLabel: "Ritz-Carlton Block (50 Rooms)", totalBooked: 45, totalRooms: 50, checkin: "Fri, Mar 13 · 14:00 Check-in", cutoffDate: "Mar 10", cutoffDaysLeft: 3, barColor: "bg-foreground/80", badge: { label: "90% booked", color: "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400" }, code: "CHAPMAN26", inventory: { "King Bed": { total: 20, booked: 18 }, "Twin Bed": { total: 20, booked: 17 }, "Suite": { total: 10, booked: 10 } } },
  { name: "Marriott Downtown", blockLabel: "Marriott Block (20 Rooms)", totalBooked: 12, totalRooms: 20, checkin: "Fri, Mar 13 · 14:00 Check-in", cutoffDate: "Mar 12", cutoffDaysLeft: 11, barColor: "bg-indigo-500", badge: { label: "60% booked", color: "bg-indigo-500/10 border-indigo-500/20 text-indigo-600 dark:text-indigo-400" }, code: "CH-WED", inventory: { "King Bed": { total: 8, booked: 7 }, "Twin Bed": { total: 8, booked: 4 }, "Deluxe King": { total: 4, booked: 1 } } },
]

function TabHotels({ slug }: { slug: string }) {
  const { data: feteData } = useFeteData(slug)
  const hotelStats = feteData ? deriveHotelStats(feteData.guests) : null
  const [manageOpen, setManageOpen] = useState(false)

  // Merge live booked counts into static hotel config
  const hotels: HotelData[] = [
    {
      name: "The Ritz-Carlton",
      blockLabel: "Ritz-Carlton Block (50 Rooms)",
      totalBooked: hotelStats?.ritz ?? 45,
      totalRooms: 50,
      checkin: "Fri, Mar 13 · 14:00 Check-in",
      cutoffDate: "Mar 10",
      cutoffDaysLeft: 3,
      barColor: "bg-foreground/80",
      badge: {
        label: `${Math.round(((hotelStats?.ritz ?? 45) / 50) * 100)}% booked`,
        color: (hotelStats?.ritz ?? 45) >= 45
          ? "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400"
          : "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400",
      },
      code: "CHAPMAN26",
      inventory: { "King Bed": { total: 20, booked: 18 }, "Twin Bed": { total: 20, booked: 17 }, "Suite": { total: 10, booked: 10 } },
    },
    {
      name: "Marriott Downtown",
      blockLabel: "Marriott Block (20 Rooms)",
      totalBooked: hotelStats?.marr ?? 12,
      totalRooms: 20,
      checkin: "Fri, Mar 13 · 14:00 Check-in",
      cutoffDate: "Mar 12",
      cutoffDaysLeft: 11,
      barColor: "bg-indigo-500",
      badge: {
        label: `${Math.round(((hotelStats?.marr ?? 12) / 20) * 100)}% booked`,
        color: "bg-indigo-500/10 border-indigo-500/20 text-indigo-600 dark:text-indigo-400",
      },
      code: "CH-WED",
      inventory: { "King Bed": { total: 8, booked: 7 }, "Twin Bed": { total: 8, booked: 4 }, "Deluxe King": { total: 4, booked: 1 } },
    },
  ]

  const totalBooked = (hotelStats?.ritz ?? 45) + (hotelStats?.marr ?? 12)
  const totalRooms = 70
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const handleCopy = (code: string) => { navigator.clipboard.writeText(code).catch(() => {}); setCopiedCode(code); setTimeout(() => setCopiedCode(null), 1800) }
  const containerVariants: Variants = { hidden: {}, visible: { transition: { staggerChildren: 0.1, delayChildren: 0.04 } } }
  const itemVariants: Variants = { hidden: { opacity: 0, y: 16, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 340, damping: 26 } } }
  return (
    <>
      <motion.div key="hotels" variants={containerVariants} initial="hidden" animate="visible" exit={{ opacity: 0, y: -6, transition: { duration: 0.22 } }} className="flex flex-col gap-4 h-full overflow-y-auto">
        <motion.div variants={itemVariants} className="flex items-center justify-between shrink-0">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/70">Room Blocks</span>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" /><span className="text-[10px] text-emerald-500 font-semibold">{totalBooked} / {totalRooms} total rooms</span></div>
            <button
              onClick={() => setManageOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs font-semibold hover:bg-muted transition-colors shadow-sm shrink-0"
            >
              <Settings size={12} />Manage
            </button>
          </div>
        </motion.div>
      <div className="flex flex-col gap-4">
        {hotels.map((h, i) => {
          const pct = Math.round((h.totalBooked / h.totalRooms) * 100)
          return (
            <motion.div key={h.name} variants={itemVariants} whileHover={{ y: -2 }} className="group relative rounded-xl bg-card border border-border p-4 flex flex-col gap-4 shadow-sm hover:shadow-md hover:border-border/80 transition-all duration-200">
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
                      <span className="inline-flex items-center gap-1 mt-1 text-[9px] font-medium px-2 py-0.5 rounded-full bg-muted border border-border/60 text-muted-foreground/60 leading-none">Cut-off: {h.cutoffDate}</span>
                    )}
                  </div>
                </div>
                <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${h.badge.color}`}>{h.badge.label}</span>
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black tabular-nums tracking-tight text-foreground leading-none">{h.totalBooked}</span>
                  <span className="text-[10px] text-muted-foreground font-medium">/ {h.totalRooms} rooms total</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <motion.div className={`h-full rounded-full ${h.barColor}`} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 280, damping: 30, delay: 0.18 + i * 0.12 }} />
                </div>
              </div>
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
                            {soldOut && <span className="shrink-0 text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-400 leading-none">Sold Out</span>}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[9px] font-medium text-muted-foreground/50 flex items-center gap-0.5 opacity-100 lg:opacity-0 lg:group-hover/row:opacity-100 group-hover/row:text-primary transition-all">View Guests <ArrowRight className="h-2.5 w-2.5 inline" /></span>
                            <span className="text-[10px] font-semibold tabular-nums text-foreground/70">{data.booked}/{data.total}</span>
                          </div>
                        </div>
                        <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
                          <motion.div className={`h-full rounded-full transition-colors ${soldOut ? "bg-rose-500/70" : "bg-foreground/40"}`} initial={{ width: 0 }} animate={{ width: `${roomPct}%` }} transition={{ type: "spring", stiffness: 280, damping: 30, delay: 0.3 + i * 0.12 }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-muted-foreground/60 font-mono tracking-wide">Block Code: {h.code}</span>
                  <button onClick={() => handleCopy(h.code)} className="cursor-pointer text-muted-foreground/50 hover:text-primary transition-colors duration-150" title="Copy block code">{copiedCode === h.code ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}</button>
                </div>
                <div className="flex items-center gap-2">
                  <button className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-muted border border-border text-[9px] font-semibold text-foreground/70 hover:bg-muted/80 hover:text-foreground transition-colors whitespace-nowrap">View Rooming List</button>
                  <button className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 text-primary text-[9px] font-semibold hover:bg-primary/20 transition-colors whitespace-nowrap"><Download className="h-2.5 w-2.5 shrink-0" />Send List</button>
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>
      <motion.div variants={itemVariants} className="rounded-xl bg-muted/40 border border-border px-4 py-2.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2"><svg width="13" height="13" viewBox="0 0 13 13" fill="none" className="text-muted-foreground/60 shrink-0"><circle cx="6.5" cy="6.5" r="5.5" stroke="currentColor" strokeWidth="1.2"/><path d="M6.5 4v3l2 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg><span className="text-[9px] text-muted-foreground/60 font-medium">Both hotels · Friday check-in</span></div>
        <button className="inline-flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg px-3 py-1.5 text-[10px] font-semibold transition-colors shadow-sm"><Download className="h-3 w-3 shrink-0" />Send Rooming Lists</button>
        </motion.div>
      </motion.div>

      <ManageHotelsModal open={manageOpen} onClose={() => setManageOpen(false)} />
    </>
    )
}

// ─── Shuttles ─────────────────────────────────────────────────────────────────

type ManifestPassenger = { id: number; name: string; initials: string; group: string; count: number; hotel: string }

const ROUTE_MANIFESTS: Record<string, ManifestPassenger[]> = {
  A: [
    { id: 1,  name: "James Holt",    initials: "JH", group: "Holt Family",     count: 2, hotel: "Ritz-Carlton" },
    { id: 2,  name: "Tom Kowalski",  initials: "TK", group: "Kowalski Family", count: 4, hotel: "Ritz-Carlton" },
    { id: 3,  name: "Ahmet Yılmaz",  initials: "AY", group: "Yılmaz Family",   count: 3, hotel: "Ritz-Carlton" },
    { id: 4,  name: "Felix Gruber",  initials: "FG", group: "Gruber Family",   count: 2, hotel: "Ritz-Carlton" },
    { id: 5,  name: "Marcus Tan",    initials: "MT", group: "Tan Family",      count: 3, hotel: "Ritz-Carlton" },
    { id: 6,  name: "Iris Quentin",  initials: "IQ", group: "Quentin Family",  count: 3, hotel: "Ritz-Carlton" },
    { id: 7,  name: "Chloe Thompson",initials: "CT", group: "Thompson Family", count: 1, hotel: "Ritz-Carlton" },
    { id: 8,  name: "Hana Sato",     initials: "HS", group: "Solo",            count: 1, hotel: "Ritz-Carlton" },
    { id: 9,  name: "Omar Khalid",   initials: "OK", group: "Khalid Family",   count: 3, hotel: "Ritz-Carlton" },
    { id: 10, name: "Zoe Adams",     initials: "ZA", group: "Adams Family",    count: 2, hotel: "Ritz-Carlton" },
    { id: 11, name: "Jack Murray",   initials: "JM", group: "Murray Family",   count: 2, hotel: "Ritz-Carlton" },
    { id: 12, name: "Freya Andersen",initials: "FA", group: "Andersen Family", count: 2, hotel: "Ritz-Carlton" },
    { id: 13, name: "Noah Fischer",  initials: "NF", group: "Solo",            count: 1, hotel: "Ritz-Carlton" },
    { id: 14, name: "Isabel Sousa",  initials: "IS", group: "Sousa Family",    count: 3, hotel: "Ritz-Carlton" },
  ],
  B: [
    { id: 1,  name: "Elena Rossi",   initials: "ER", group: "Solo",           count: 1, hotel: "Marriott" },
    { id: 2,  name: "Priya Sharma",  initials: "PS", group: "Sharma Group",   count: 3, hotel: "Marriott" },
    { id: 3,  name: "Robert Dalton", initials: "RD", group: "Dalton Family",  count: 2, hotel: "Marriott" },
    { id: 4,  name: "Nina Petrov",   initials: "NP", group: "Solo",           count: 1, hotel: "Marriott" },
    { id: 5,  name: "Carlos Mendez", initials: "CM", group: "Mendez Family",  count: 3, hotel: "Marriott" },
    { id: 6,  name: "Sarah Wilson",  initials: "SW", group: "Wilson Family",  count: 2, hotel: "Marriott" },
    { id: 7,  name: "Jake Lawson",   initials: "JL", group: "Solo",           count: 1, hotel: "Marriott" },
    { id: 8,  name: "Mia Fischer",   initials: "MF", group: "Fischer Group",  count: 3, hotel: "Marriott" },
    { id: 9,  name: "Victor Sorin",  initials: "VS", group: "Sorin Family",   count: 2, hotel: "Marriott" },
    { id: 10, name: "Ravi Nair",     initials: "RN", group: "Solo",           count: 1, hotel: "Marriott" },
    { id: 11, name: "Dana Popescu",  initials: "DP", group: "Popescu Family", count: 3, hotel: "Marriott" },
  ],
}

function getPassengerRows(routeId: string, capacity: number) {
  const manifest = ROUTE_MANIFESTS[routeId] ?? []
  let cumulative = 0
  return manifest.map((p) => {
    const start = cumulative
    cumulative += p.count
    return { ...p, cumStart: start, cumEnd: cumulative, isOverflow: cumulative > capacity }
  })
}

function ManifestModal({ route, onClose }: { route: { id: string; from: string; to: string; departure: string; passengers: number; capacity: number }; onClose: () => void }) {
  const isOver = route.passengers > route.capacity
  const overflowCount = Math.max(0, route.passengers - route.capacity)
  const rows = getPassengerRows(route.id, route.capacity)
  return (
    <AnimatePresence>
      <motion.div key="manifest-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <motion.div key="manifest-modal" initial={{ opacity: 0, scale: 0.95, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 12 }} transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }} className="fixed inset-0 z-[101] flex items-center justify-center p-4 pointer-events-none">
        <div className="pointer-events-auto w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden max-h-[85vh]" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isOver ? "bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400" : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"}`}><Bus size={15} /></div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">Route {route.id} Passenger Manifest</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{route.from} → {route.to} · Dep. {route.departure}</p>
              </div>
            </div>
            <button onClick={onClose} className="ml-3 shrink-0 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"><X size={13} className="text-slate-500" /></button>
          </div>
          {isOver && (
            <div className="flex items-center gap-2.5 px-5 py-3 bg-rose-50 dark:bg-rose-500/10 border-b border-rose-200 dark:border-rose-500/20 shrink-0">
              <AlertCircle size={14} className="text-rose-500 shrink-0" />
              <span className="text-[11px] font-bold text-rose-700 dark:text-rose-400">⚠️ {route.passengers}/{route.capacity} Passengers — {overflowCount} Guest{overflowCount > 1 ? "s" : ""} require immediate reassignment</span>
            </div>
          )}
          <div className="flex items-center justify-between px-5 py-2.5 border-b border-slate-200/60 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-800/30 shrink-0">
            <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Passenger</span>
            <div className="flex items-center gap-3">
              <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Party</span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 w-16 text-right">Action</span>
            </div>
          </div>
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
                    <span className="shrink-0 w-5 text-center text-[9px] font-bold tabular-nums text-slate-300 dark:text-slate-600">{idx + 1}</span>
                    <div className={`shrink-0 flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold ${p.isOverflow ? "bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 ring-2 ring-rose-300 dark:ring-rose-500/40" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"}`}>{p.initials}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className={`text-[12px] font-semibold leading-snug truncate ${p.isOverflow ? "text-rose-700 dark:text-rose-300" : "text-slate-800 dark:text-slate-200"}`}>{p.name}</p>
                        {p.isOverflow && <span className="ml-1 shrink-0 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-600 bg-rose-100 dark:bg-rose-500/20 border border-rose-300 dark:border-rose-500/30 rounded-full leading-none">Overflow</span>}
                      </div>
                      <p className={`text-[10px] leading-none mt-0.5 truncate ${p.isOverflow ? "text-rose-400 dark:text-rose-500" : "text-slate-400 dark:text-slate-500"}`}>{p.group} · {p.hotel}</p>
                    </div>
                    <span className={`shrink-0 text-[10px] font-bold tabular-nums w-6 text-center ${p.isOverflow ? "text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400"}`}>{p.count}</span>
                    <button className={`shrink-0 flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1.5 rounded-lg border transition-colors ${p.isOverflow ? "border-rose-400 dark:border-rose-500/50 bg-rose-600 text-white hover:bg-rose-700 shadow-sm" : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"}`}><ArrowRight size={10} className="shrink-0" />{p.isOverflow ? "Reassign" : "Move"}</button>
                  </div>
                </React.Fragment>
              )
            })}
          </div>
          <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between shrink-0">
            <span className="text-[10px] text-slate-400 dark:text-slate-500 tabular-nums font-medium">{route.passengers} / {route.capacity} seats filled</span>
            <div className="flex items-center gap-2">
              <button className="flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"><Download size={11} className="shrink-0" />Export</button>
              <button onClick={onClose} className="text-[11px] font-semibold px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-700 dark:hover:bg-white transition-colors">Close</button>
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
            const rawPct = Math.round((r.passengers / r.capacity) * 100)
            const isOver = r.passengers > r.capacity
            const barPct = Math.min(rawPct, 100)
            const isDeparted = r.status === "Departed"
            const statusBadge = isOver
              ? <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-400">Over Capacity</span>
              : isDeparted
                ? <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">Departed</span>
                : <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">Waiting</span>
            return (
              <motion.div key={r.id} initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.45, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }} className={`group relative bg-card border rounded-xl p-5 flex flex-col gap-3 hover:shadow-md transition-all cursor-default ${isOver ? "border-rose-400/40 hover:border-rose-400/60" : "border-border hover:border-border/80"}`}>
                {isOver && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/20">
                    <AlertCircle size={13} className="text-rose-500 shrink-0" />
                    <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400">{r.passengers - r.capacity} guests over capacity — reassignment required</span>
                  </div>
                )}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className={`mt-0.5 shrink-0 flex h-7 w-7 items-center justify-center rounded-lg ${isOver ? "bg-rose-500/15 text-rose-500" : "bg-muted text-muted-foreground"}`}><Bus size={14} /></div>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-xs font-bold tracking-tight text-foreground truncate">Route {r.id}: {r.from} → {r.to}</span>
                      <span className="text-[10px] text-muted-foreground/60">Departure · {r.departure}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">{statusBadge}</div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground/70">{r.passengers} / {r.capacity} Passengers</span>
                    <span className={`text-[10px] tabular-nums font-bold ${isOver ? "text-rose-600 dark:text-rose-400" : "text-foreground/80 font-semibold"}`}>{rawPct}% filled</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <motion.div className={`h-full rounded-full ${isOver ? "bg-rose-500" : isDeparted ? "bg-foreground/80" : "bg-indigo-500"}`} initial={{ width: 0 }} animate={{ width: `${barPct}%` }} transition={{ duration: 0.75, delay: 0.2 + i * 0.12, ease: [0.22, 1, 0.36, 1] }} />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button onClick={() => setActiveManifest(r.id)} className="flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm py-1.5 px-3 rounded-md font-medium transition-colors"><Users size={12} className="shrink-0" />View Manifest</button>
                  <button className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-primary bg-muted hover:bg-primary/10 border border-border hover:border-primary/20 rounded-md px-2.5 py-1.5 transition-colors"><Download size={10} className="shrink-0" />Download</button>
                </div>
              </motion.div>
            )
          })}
        </div>
      </motion.div>
    </>
  )
}

// ─── Tab: Broadcasts ─────────────────────────────────────────────────────────

function TabBroadcasts() {
  return (
    <motion.div
      key="broadcasts"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center justify-center h-full min-h-[480px] gap-6 text-center"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
        <Megaphone className="h-7 w-7 text-indigo-500" strokeWidth={1.6} />
      </div>
      <div className="flex flex-col gap-2 max-w-sm">
        <div className="flex items-center justify-center gap-2">
          <h2 className="text-lg font-bold tracking-tight text-foreground">Broadcasts</h2>
          <span className="text-[10px] font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400 rounded px-1.5 py-0.5 leading-none">PRO</span>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Send personalized SMS and email updates to your guests — reminders, schedule changes, and day-of logistics — all from one place.
        </p>
      </div>
      <div className="flex flex-col gap-2 w-full max-w-xs">
        {[
          "Bulk SMS & email to all guests",
          "Per-group targeted messages",
          "Day-of schedule push notifications",
          "RSVP reminder sequences",
        ].map((feat) => (
          <div key={feat} className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-card border border-border text-sm text-muted-foreground">
            <div className="h-1.5 w-1.5 rounded-full bg-indigo-400 shrink-0" />
            {feat}
          </div>
        ))}
      </div>
      <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors">
        <Zap className="h-3.5 w-3.5" strokeWidth={2} />
        Upgrade to PRO
      </button>
    </motion.div>
  )
}

// ─── Tab: Vendors ────────────────────────────────────────────────────────────

function TabVendors() {
  return (
    <motion.div
      key="vendors"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center justify-center h-full min-h-[480px] gap-5 text-center"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 border border-violet-500/20">
        <Store className="h-7 w-7 text-violet-500" strokeWidth={1.6} />
      </div>
      <div className="flex flex-col gap-1.5 max-w-sm">
        <h2 className="text-lg font-bold tracking-tight text-foreground">Vendors</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Manage all your vendor contacts, contracts, and delivery confirmations in one place.
        </p>
      </div>
      <span className="text-xs text-muted-foreground/50 font-medium tracking-wide uppercase">Coming Soon</span>
    </motion.div>
  )
}

// ─── Tab: Timeline ────────────────────────────────────────────────────────────

function TabTimeline() {
  return (
    <motion.div
      key="timeline"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center justify-center h-full min-h-[480px] gap-5 text-center"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-500/10 border border-sky-500/20">
        <Clock className="h-7 w-7 text-sky-500" strokeWidth={1.6} />
      </div>
      <div className="flex flex-col gap-1.5 max-w-sm">
        <h2 className="text-lg font-bold tracking-tight text-foreground">Timeline</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Build your wedding day minute-by-minute schedule and share it with your team and vendors.
        </p>
      </div>
      <span className="text-xs text-muted-foreground/50 font-medium tracking-wide uppercase">Coming Soon</span>
    </motion.div>
  )
}

// ─── Tab: Budget ──────────────────────────────────────────────────────────────

function TabBudget() {
  return (
    <motion.div
      key="budget"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center justify-center h-full min-h-[480px] gap-5 text-center"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
        <Wallet className="h-7 w-7 text-emerald-500" strokeWidth={1.6} />
      </div>
      <div className="flex flex-col gap-1.5 max-w-sm">
        <h2 className="text-lg font-bold tracking-tight text-foreground">Budget</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Track every expense, compare estimates to actuals, and keep your wedding spending on target.
        </p>
      </div>
      <span className="text-xs text-muted-foreground/50 font-medium tracking-wide uppercase">Coming Soon</span>
    </motion.div>
  )
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function DashboardPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<TabKey>("overview")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)

  // ── Auth session + tier ───────────────────────────────────────────────────
  const [orgName, setOrgName]       = useState<string>("Workspace")
  const [orgEmail, setOrgEmail]     = useState<string>("")
  const [orgInitials, setOrgInitials] = useState<string>("WS")
  const [profileTier, setProfileTier] = useState<string>("free")
  const [currentSlug, setCurrentSlug] = useState<string>("")

  useEffect(() => {
    const supabase = createClient()

    // Derive slug from pathname: /dashboard/[slug]
    const pathParts = window.location.pathname.split("/")
    const slugFromPath = pathParts[pathParts.length - 1] ?? ""
    setCurrentSlug(slugFromPath)

    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const company = (user.user_metadata?.company_name as string | undefined)?.trim()
      const email   = user.email ?? ""
      const display = company || email.split("@")[0] || "Workspace"
      const initials = display
        .split(/[\s\-_]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w: string) => w[0].toUpperCase())
        .join("")
      setOrgName(display)
      setOrgEmail(email)
      setOrgInitials(initials || "WS")

      // Fetch profile tier for PRO feature gating
      const { data: profile } = await supabase
        .from("profiles")
        .select("tier")
        .eq("id", user.id)
        .single()
      if (profile?.tier) setProfileTier(profile.tier)
    })
  }, [])

  // Global Cmd+K / Ctrl+K listener
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setCommandOpen((v) => !v)
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [])



  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/login")
    router.refresh()
  }


    const MOCK_EVENTS = [
      { id: "1", name: "Chapman Wedding", date: "Mar 14, 2026", active: true },
      { id: "2", name: "Martinez Quinceañera", date: "Apr 5, 2026", active: false },
      { id: "3", name: "Johnson Anniversary", date: "May 22, 2026", active: false },
    ]

    return (
      <div className="dashboard-root h-screen overflow-hidden bg-background flex flex-col">
        <div className="flex flex-1 min-h-0 overflow-hidden relative">

          {/* ── Sidebar backdrop (mobile / click-outside close) ── */}
          <AnimatePresence>
            {sidebarOpen && (
              <motion.div
                key="backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-30 bg-black/20 backdrop-blur-[1px]"
                onClick={() => setSidebarOpen(false)}
              />
            )}
          </AnimatePresence>

          {/* ── Sidebar ── */}
          <motion.aside
            initial={false}
            animate={{ x: sidebarOpen ? 0 : "-100%" }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed left-0 top-0 bottom-0 z-40 w-60 border-r border-border bg-card/95 backdrop-blur-xl flex flex-col shadow-2xl"
          >
            {/* ── Event Switcher ── */}
            <div className="px-3 pt-4 pb-2 shrink-0">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-muted/60 hover:bg-muted border border-border/60 hover:border-border transition-all duration-150 group">
                    <div className="h-7 w-7 rounded-lg bg-foreground flex items-center justify-center shrink-0">
                      <CalendarDays className="h-3.5 w-3.5 text-background" strokeWidth={2} />
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">Chapman Wedding</p>
                      <p className="text-[10px] text-muted-foreground/60">Mar 14, 2026</p>
                    </div>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors shrink-0" strokeWidth={2} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" sideOffset={6} className="w-56 rounded-xl shadow-xl border-border/80">
                  <DropdownMenuLabel className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50 px-2 pb-1">Your Events</DropdownMenuLabel>
                  {MOCK_EVENTS.map((ev) => (
                    <DropdownMenuItem key={ev.id} className="flex items-center gap-2.5 px-3 py-2 cursor-pointer rounded-lg mx-1">
                      <div className={`h-2 w-2 rounded-full shrink-0 ${ev.active ? "bg-emerald-500" : "bg-muted-foreground/30"}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{ev.name}</p>
                        <p className="text-[10px] text-muted-foreground/60">{ev.date}</p>
                      </div>
                      {ev.active && <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" strokeWidth={2.5} />}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator className="my-1" />
                  <DropdownMenuItem className="flex items-center gap-2.5 px-3 py-2 cursor-pointer rounded-lg mx-1 text-primary font-semibold">
                    <div className="h-5 w-5 rounded-md border-2 border-primary/50 flex items-center justify-center">
                      <Plus className="h-3 w-3 text-primary" strokeWidth={2.5} />
                    </div>
                    Create New Event
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* ── Nav ── */}
            <div className="px-3 pt-2 pb-1">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/40 px-1 pb-2">Workspace</p>
            </div>
            <nav className="flex flex-col gap-0.5 px-3 flex-1 overflow-y-auto">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon, isActive = activeTab === item.tab
                  return (
                    <button
                      key={item.label}
                      onClick={() => { setActiveTab(item.tab); setSidebarOpen(false) }}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 w-full text-left ${isActive ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                      <span className="flex-1 truncate">{item.label}</span>
                        {item.pro && (
                          profileTier === "max" ? (
                            <span className="text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-400 rounded px-1.5 py-0.5 leading-none shrink-0 ring-1 ring-amber-300/60 dark:ring-amber-400/30">
                              MAX
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400 rounded px-1.5 py-0.5 leading-none shrink-0">
                              PRO
                            </span>
                          )
                        )}
                    </button>
                  )
                })}
            </nav>



            {/* ── User Profile Dropdown ── */}
            <div className="px-3 pb-4 shrink-0">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-muted transition-all duration-150 group border border-transparent hover:border-border/50">
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback className="text-[11px] font-bold bg-foreground text-background">{orgInitials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 text-left min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{orgName}</p>
                        <p className="text-[10px] text-muted-foreground/60 truncate">{orgEmail || "Agency"}</p>
                    </div>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors shrink-0" strokeWidth={2} />
                  </button>
                </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" side="top" sideOffset={8} className="w-56 rounded-xl shadow-xl border-border/80 mb-1">
                      <div className="px-3 py-2.5 border-b border-border/60">
                        <p className="text-sm font-semibold text-foreground truncate">{orgName}</p>
                        <p className="text-[11px] text-muted-foreground/60 mt-0.5 truncate">{orgEmail}</p>
                      </div>
                    <div className="py-1">
                      <DropdownMenuItem className="flex items-center gap-2.5 px-3 py-2 cursor-pointer rounded-lg mx-1 text-sm">
                        <Settings className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.8} />
                        Workspace Settings
                      </DropdownMenuItem>
                      <DropdownMenuItem className="flex items-center gap-2.5 px-3 py-2 cursor-pointer rounded-lg mx-1 text-sm">
                        <UserCheck className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.8} />
                        Team &amp; Members
                      </DropdownMenuItem>
                      <DropdownMenuItem className="flex items-center gap-2.5 px-3 py-2 cursor-pointer rounded-lg mx-1 text-sm">
                        <CreditCard className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.8} />
                        Billing &amp; Plans
                      </DropdownMenuItem>
                      <DropdownMenuItem className="flex items-center gap-2.5 px-3 py-2 cursor-pointer rounded-lg mx-1 text-sm">
                        <Lock className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.8} />
                        Security
                      </DropdownMenuItem>
                    </div>
                        <DropdownMenuGroup>
                        <DropdownMenuItem
                        className="flex items-center gap-2.5 px-3 py-2 cursor-pointer rounded-lg mx-1 text-sm"
                        onClick={() => {
                          window.location.href = "mailto:studio@flormontana.site?subject=%5BFeteOS%5D%20Bug%20Report%20%2F%20Support%20Request"
                        }}
                      >
                          <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.8} />
                          Help
                        </DropdownMenuItem>
          </DropdownMenuGroup>

                      <DropdownMenuItem onClick={handleSignOut} className="flex items-center gap-2.5 px-3 py-2 cursor-pointer rounded-lg mx-1 mb-1 text-sm text-rose-500 focus:text-rose-500 focus:bg-rose-500/10">
                        <LogOut className="h-3.5 w-3.5" strokeWidth={1.8} />
                        Sign Out
                      </DropdownMenuItem>
                  </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </motion.aside>

          {/* ── Main content (always full-width, sidebar overlays) ── */}
          <main className={`flex-1 flex flex-col min-w-0 overflow-hidden bg-background`}>

              {/* ── Toolbar ── */}
              <div className="shrink-0 h-11 px-4 bg-card/80 backdrop-blur-sm border-b border-border flex items-center justify-between gap-3">

                    {/* Left: sidebar toggle */}
                    <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => setSidebarOpen((v) => !v)}
                      className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-muted transition-colors shrink-0 text-muted-foreground hover:text-foreground"
                    >
                      <PanelLeft className="h-4 w-4" strokeWidth={1.8} />
                    </button>
                  </div>

                  {/* Right: search + theme toggle */}
                  <div className="flex items-center gap-2 shrink-0">
                      {/* Global Search — opens Command Palette */}
                      <button
                        onClick={() => setCommandOpen(true)}
                        className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/60 hover:bg-muted border border-border/60 hover:border-border transition-all duration-150 text-muted-foreground hover:text-foreground"
                      >
                        <Search className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                        <span className="text-xs">Search...</span>
                        <span className="flex items-center gap-0.5 ml-1 pl-2 border-l border-border/60">
                          <Command className="h-2.5 w-2.5" strokeWidth={2} />
                          <span className="text-[10px] font-medium">K</span>
                        </span>
                      </button>
                      </div>
              </div>

              {/* ── Tab content ── */}
            <div className={`flex-1 p-6 relative overflow-auto bg-muted/30 ${activeTab === "seating" ? "overflow-visible" : ""}`}>
              <AnimatePresence mode="wait">
                    {activeTab === "overview"    && <TabOverview    key="overview"    onNavigate={setActiveTab} slug={currentSlug} />}
                    {activeTab === "songs"       && <TabSongs       key="songs"       />}
                      {activeTab === "seating"     && <TabSeating     key="seating"     slug={currentSlug} />}
                      {activeTab === "guests"      && <TabGuests      key="guests"      slug={currentSlug} />}
                      {activeTab === "hotels"      && <TabHotels      key="hotels"      slug={currentSlug} />}
                    {activeTab === "shuttles"    && <TabShuttles    key="shuttles"    />}
                    {activeTab === "vendors"     && <TabVendors     key="vendors"     />}
                    {activeTab === "timeline"    && <TabTimeline    key="timeline"    />}
                    {activeTab === "budget"      && <TabBudget      key="budget"      />}
                      {activeTab === "broadcasts"  && <TabBroadcasts  key="broadcasts"  />}
                      {activeTab === "analytics"   && <TabAnalytics   key="analytics"   />}
                      {activeTab === "rsvp-builder" && <TabRsvpBuilder key="rsvp-builder" />}
              </AnimatePresence>

              </div>
            </main>
          </div>

          {/* ── Global Command Palette ── */}
          <GlobalCommandPalette
            open={commandOpen}
            onOpenChange={setCommandOpen}
            onNavigate={(tab) => { setActiveTab(tab); setSidebarOpen(false) }}
            onAction={(action) => {
              if (action === "export-dj") setActiveTab("songs")
            }}
          />

        </div>
    )
}

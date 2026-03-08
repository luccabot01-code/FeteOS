"use client"

import React, { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  LayoutDashboard,
  Users,
  TableProperties,
  Building2,
  MapPin,
  Music2,
  TrendingUp,
  ArrowRight,
  Armchair,
  Bus,
  AlertCircle,
  Search,
  SlidersHorizontal,
  UserPlus,
} from "lucide-react"

// ─── Types ───────────────────────────────────────────────────────────────────

type TabKey = "overview" | "guests" | "seating"

// ─── Nav Items ───────────────────────────────────────────────────────────────

const NAV_ITEMS: { icon: React.ElementType; label: string; tab: TabKey }[] = [
  { icon: LayoutDashboard, label: "Overview", tab: "overview" },
  { icon: Users,           label: "Guests",   tab: "guests"   },
  { icon: TableProperties, label: "Seating",  tab: "seating"  },
]

const NAV_PASSIVE = [
  { icon: Building2, label: "Hotels"    },
  { icon: MapPin,    label: "Shuttles"  },
  { icon: Music2,    label: "Songs"     },
  { icon: TrendingUp,label: "Analytics" },
]

// ─── Overview Tab ────────────────────────────────────────────────────────────

const METRICS = [
  { label: "RSVP Status",     value: "143/150", sub: "Confirmed",          trend: "Deadline in 3 days",  trendColor: "text-emerald-500",        badge: null,               breakdown: "131 Adults · 12 Children" },
  { label: "Meal Selections", value: "143",     sub: "Total Meals Locked", trend: "Ready for Kitchen",   trendColor: "text-emerald-500",        badge: null,               breakdown: "65 Beef · 48 Salmon · 12 Kids" },
  { label: "Seating Plan",    value: "134/143", sub: "Seated",             trend: null,                  trendColor: null,                      badge: { label: "9 Unseated", color: "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400" }, breakdown: null },
  { label: "Hotel Blocks",    value: "57/70",   sub: "Rooms Booked",       trend: "2 Hotels",            trendColor: "text-muted-foreground/60", badge: null,               breakdown: "Ritz-Carlton & Marriott" },
  { label: "Shuttle",         value: "54",      sub: "Passengers",         trend: "2 Routes Planned",    trendColor: "text-blue-500",           badge: null,               breakdown: null },
  { label: "Pending RSVPs",   value: "6",       sub: "Awaiting Response",  trend: "1 Declined",          trendColor: "text-rose-500",           badge: null,               breakdown: "Follow up required" },
]

const CRITICAL_ACTIONS = [
  {
    icon: Armchair,
    iconBg: "bg-amber-100 dark:bg-amber-500/10 text-amber-600",
    title: "9 confirmed guests need table assignments",
    desc: "Seating chart must be finalized in 3 days",
    action: "Resolve in Seating",
    badgeColor: "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400",
    dotColor: "bg-amber-400",
  },
  {
    icon: Building2,
    iconBg: "bg-indigo-100 dark:bg-indigo-500/10 text-indigo-600",
    title: "Ritz-Carlton block is 90% full",
    desc: "Only 5 rooms remaining — guests may need alternative",
    action: "Manage Inventory",
    badgeColor: "bg-indigo-500/10 border-indigo-500/30 text-indigo-600 dark:text-indigo-400",
    dotColor: "bg-indigo-400",
  },
  {
    icon: Bus,
    iconBg: "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600",
    title: "Shuttle Route B exceeding capacity",
    desc: "22/20 passengers — 2 guests over capacity",
    action: "View Route B",
    badgeColor: "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400",
    dotColor: "bg-emerald-400",
  },
]

function MiniOverviewTab() {
  return (
    <div className="flex flex-col gap-3 h-full">
      <div className="grid grid-cols-3 gap-2">
        {METRICS.map((m) => (
          <div key={m.label} className="rounded-xl border border-border bg-background/70 p-2.5 flex flex-col gap-0.5">
            <p className="text-[9px] text-muted-foreground/70 font-medium uppercase tracking-wider leading-none mb-0.5">{m.label}</p>
            <p className="text-base font-extrabold tracking-tight leading-none">{m.value}</p>
            <p className="text-[9px] text-muted-foreground leading-none mt-0.5">{m.sub}</p>
            {m.badge && (
              <span className={`inline-flex items-center mt-1 text-[8px] font-semibold border rounded-full px-1.5 py-0.5 leading-none w-fit ${m.badge.color}`}>{m.badge.label}</span>
            )}
            {m.breakdown && (
              <span className="inline-block mt-1 text-[8px] font-medium text-muted-foreground/60 bg-muted/60 border border-border/50 rounded-full px-1.5 py-0.5 leading-none w-fit truncate max-w-full">{m.breakdown}</span>
            )}
            {m.trend && <span className={`text-[8px] font-medium mt-0.5 leading-none ${m.trendColor}`}>{m.trend}</span>}
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-background/60 overflow-hidden flex-1">
        <div className="px-3 py-2 border-b border-border/60 flex items-center justify-between bg-muted/20">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-pulse" />
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">Critical Action Items</span>
          </div>
          <span className="text-[8px] font-bold px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400">3 urgent</span>
        </div>
        <div className="flex flex-col divide-y divide-border/40">
          {CRITICAL_ACTIONS.map((item, i) => {
            const Icon = item.icon
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.28, delay: i * 0.07 }}
                className="flex items-center gap-3 px-3 py-3 transition-colors"
              >
                <div className={`flex items-center justify-center w-7 h-7 rounded-full shrink-0 ${item.iconBg}`}>
                  <Icon size={13} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-semibold text-foreground/90 leading-snug">{item.title}</p>
                  <p className="text-[9px] text-muted-foreground/60 mt-0.5 leading-snug">{item.desc}</p>
                </div>
                <div className="shrink-0 inline-flex items-center gap-1 text-[8px] font-medium px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                  {item.action}
                  <ArrowRight className="h-2 w-2 shrink-0" />
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ─── Guests Tab ───────────────────────────────────────────────────────────────

const MINI_GUESTS = [
  { id: 1,  name: "Ahmet Yılmaz",   initials: "AY", group: "Yılmaz Family",    status: "Attending" as const, meal: "Filet Mignon",    allergy: "Peanut",   color: "bg-indigo-500",  companions: 2 },
  { id: 2,  name: "Elena Rossi",    initials: "ER", group: "Solo",             status: "Attending" as const, meal: "Vegan Risotto",   allergy: "Gluten",   color: "bg-rose-500",    companions: 0 },
  { id: 3,  name: "James Holt",     initials: "JH", group: "Holt Family",     status: "Attending" as const, meal: "Filet Mignon",    allergy: null,       color: "bg-slate-700",   companions: 1 },
  { id: 4,  name: "Priya Sharma",   initials: "PS", group: "Sharma Group",    status: "Attending" as const, meal: "Vegan Risotto",   allergy: "Dairy",    color: "bg-violet-500",  companions: 2 },
  { id: 5,  name: "Tom Kowalski",   initials: "TK", group: "Kowalski Family", status: "Attending" as const, meal: "Chicken Supreme", allergy: null,       color: "bg-amber-600",   companions: 3 },
  { id: 6,  name: "Sarah Mitchell", initials: "SM", group: "Solo",            status: "Pending"   as const, meal: "—",               allergy: null,       color: "bg-teal-500",    companions: 0 },
  { id: 7,  name: "Marcus Webb",    initials: "MW", group: "Webb Family",     status: "Pending"   as const, meal: "—",               allergy: null,       color: "bg-cyan-600",    companions: 1 },
  { id: 8,  name: "Olivia Chen",    initials: "OC", group: "Chen Party",      status: "Pending"   as const, meal: "—",               allergy: null,       color: "bg-pink-500",    companions: 2 },
  { id: 9,  name: "Sophie Durant",  initials: "SD", group: "Durant Group",    status: "Declined"  as const, meal: "—",               allergy: null,       color: "bg-red-400",     companions: 1 },
]

const STATUS_COUNTS = { All: 150, Attending: 143, Pending: 6, Declined: 1 }
type StatusFilter = "All" | "Attending" | "Pending" | "Declined"

function MiniGuestsTab() {
  const displayed = MINI_GUESTS

  const statusBadge = (s: "Attending" | "Pending" | "Declined") => {
    if (s === "Attending") return <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">Attending</span>
    if (s === "Pending")   return <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">Pending</span>
    return <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400">Declined</span>
  }

  const pills: { key: StatusFilter; label: string }[] = [
    { key: "All",       label: `All (${STATUS_COUNTS.All})`             },
    { key: "Attending", label: `Attending (${STATUS_COUNTS.Attending})` },
    { key: "Pending",   label: `Pending (${STATUS_COUNTS.Pending})`     },
    { key: "Declined",  label: `Declined (${STATUS_COUNTS.Declined})`   },
  ]

  return (
    <motion.div
      key="guests"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col h-full gap-2.5 min-h-0"
    >
      <div className="flex items-center gap-1.5 flex-wrap shrink-0">
        <div className="relative w-32 shrink-0">
          <Search size={11} className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground/50 pointer-events-none" />
          <input
            type="text"
            readOnly
            placeholder="Search guests…"
            className="w-full pl-6 pr-2 py-1 text-[11px] rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
          />
        </div>
        <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border border-border text-muted-foreground bg-background">
          <SlidersHorizontal size={10} />
          Filter
        </div>
        <div className="flex items-center gap-1 flex-wrap flex-1">
          {pills.map((p) => (
            <div
              key={p.key}
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold ${p.key === "All" ? "bg-foreground text-background" : "bg-muted text-muted-foreground"}`}
            >
              {p.label}
            </div>
          ))}
        </div>
        <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-foreground text-background text-[10px] font-semibold shrink-0">
          <UserPlus size={10} />
          Add
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden flex-1 flex flex-col min-h-0">
        <div className="grid grid-cols-[2fr_0.8fr_1.6fr] items-center px-3 py-1.5 border-b border-border bg-muted/40 shrink-0">
          {["Guest / Group", "Status", "Meal & Dietary"].map((h) => (
            <span key={h} className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60">{h}</span>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto">
          {displayed.map((g, i) => (
            <motion.div
              key={`${g.id}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: i * 0.035 }}
              className="grid grid-cols-[2fr_0.8fr_1.6fr] items-start px-3 py-2 border-b border-border/50 last:border-0 transition-colors"
            >
              <div className="flex items-start gap-2 min-w-0 pr-1">
                <div className={`w-6 h-6 rounded-full ${g.color} flex items-center justify-center shrink-0 mt-0.5`}>
                  <span className="text-[8px] font-bold text-white tracking-tight">{g.initials}</span>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-foreground leading-snug truncate">{g.name}</p>
                  <p className="text-[9px] text-muted-foreground/70 leading-none mt-0.5 truncate">{g.group === "Solo" ? "Solo guest" : g.group}</p>
                  {g.companions > 0 && (
                    <p className="text-[9px] text-muted-foreground/50 mt-0.5">+{g.companions} guest{g.companions > 1 ? "s" : ""}</p>
                  )}
                </div>
              </div>
              <div className="pt-0.5">
                {statusBadge(g.status)}
              </div>
              <div className="min-w-0 pt-0.5">
                {g.status !== "Attending" ? (
                  <span className="text-[10px] text-muted-foreground/30 font-light">—</span>
                ) : (
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-[10px] font-semibold text-foreground leading-snug">{g.meal}</span>
                    {g.allergy && (
                      <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-full text-[8px] font-bold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 leading-none shrink-0">
                        <AlertCircle size={7} className="shrink-0" />
                        {g.allergy}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

// ─── Seating Tab ──────────────────────────────────────────────────────────────

const SEATING_TABLES = [
  { id: "t1",  label: "VIP Table 1",          capacity: 10, filled: 10 },
  { id: "t2",  label: "Groom Family",          capacity: 12, filled: 12 },
  { id: "t3",  label: "Bride Family",          capacity: 10, filled:  8 },
  { id: "t4",  label: "Groom Uni Friends",     capacity: 12, filled: 10 },
  { id: "t5",  label: "Bride HS Friends",      capacity: 12, filled: 12 },
  { id: "t6",  label: "Work Colleagues",       capacity: 10, filled:  8 },
  { id: "t7",  label: "Groom HS Friends",      capacity: 10, filled: 10 },
  { id: "t8",  label: "International Guests",  capacity: 12, filled: 12 },
  { id: "t9",  label: "Bride Uni Friends",     capacity: 12, filled: 11 },
  { id: "t10", label: "Extended Family",       capacity: 10, filled:  9 },
  { id: "t11", label: "Childhood Friends",     capacity: 12, filled: 12 },
  { id: "t12", label: "VIP Table 2",           capacity: 20, filled: 20 },
]

const UNSEATED_INIT = [
  { id: "g1", name: "Ahmet Yılmaz",    size: 3 },
  { id: "g2", name: "Elena Rodriguez", size: 2 },
  { id: "g3", name: "James Holt",      size: 1 },
  { id: "g4", name: "Michael Scott",   size: 1 },
  { id: "g5", name: "Sarah Connor",    size: 1 },
  { id: "g6", name: "Olivia Chen",     size: 1 },
]

function MiniTableSVG({ capacity, filled, isHighlighted }: { capacity: number; filled: number; isHighlighted: boolean }) {
  const W = 72, H = 60, TABLE_W = 36, TABLE_H = 20
  const TABLE_X = (W - TABLE_W) / 2, TABLE_Y = (H - TABLE_H) / 2, TR = 4
  const topCount = Math.ceil(capacity / 2), bottomCount = Math.floor(capacity / 2)
  const SEAT_R = 4
  const seats: { cx: number; cy: number; idx: number }[] = []
  const topGap = TABLE_W / (topCount + 1)
  for (let i = 0; i < topCount; i++) seats.push({ cx: TABLE_X + topGap * (i + 1), cy: TABLE_Y - SEAT_R - 3, idx: i })
  const botGap = TABLE_W / (bottomCount + 1)
  for (let i = 0; i < bottomCount; i++) seats.push({ cx: TABLE_X + botGap * (i + 1), cy: TABLE_Y + TABLE_H + SEAT_R + 3, idx: topCount + i })

  const accentColor = isHighlighted ? "#6366f1" : "#64748b"
  const tableFill = isHighlighted ? "rgba(99,102,241,0.10)" : "rgba(255,255,255,0.07)"
  const tableStroke = isHighlighted ? accentColor : "#e2e8f0"

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none" style={{ filter: "drop-shadow(0 1px 3px rgba(0,0,0,0.1))" }}>
      <rect x={TABLE_X} y={TABLE_Y} width={TABLE_W} height={TABLE_H} rx={TR} fill={tableFill} stroke={tableStroke} strokeWidth="1.2" />
      <rect x={TABLE_X + 2} y={TABLE_Y + 1} width={TABLE_W - 4} height={5} rx={2.5} fill="rgba(255,255,255,0.12)" />
      {seats.map((s) => {
        const isSeated = s.idx < filled
        return (
          <circle
            key={s.idx}
            cx={s.cx} cy={s.cy} r={SEAT_R}
            fill={isSeated ? accentColor : "transparent"}
            stroke={isSeated ? accentColor : tableStroke}
            strokeWidth="1"
            opacity={isSeated ? 1 : 0.3}
          />
        )
      })}
      {isHighlighted && (
        <rect x={TABLE_X - 2} y={TABLE_Y - 2} width={TABLE_W + 4} height={TABLE_H + 4} rx={TR + 2} fill="none" stroke={accentColor} strokeWidth="1.2" strokeDasharray="3 2" opacity="0.5" />
      )}
    </svg>
  )
}

function MiniSeatingTab() {
  const [droppedId, setDroppedId] = useState<string | null>(null)
  const [unseated, setUnseated] = useState(UNSEATED_INIT)

  const totalSeated = SEATING_TABLES.reduce((s, t) => s + t.filled, 0)

  useEffect(() => {
    if (unseated.length === 0) return
    const timer = setTimeout(() => {
      const first = unseated[0]
      setDroppedId(first.id)
      setTimeout(() => {
        setUnseated((prev) => prev.filter((g) => g.id !== first.id))
        setDroppedId(null)
      }, 400)
    }, 1800)
    return () => clearTimeout(timer)
  }, [unseated])

  return (
    <motion.div
      key="seating"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col gap-2 h-full"
    >
      <div className="flex items-center justify-between shrink-0">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">Seating Layout</span>
        <div className="flex items-center gap-2">
          <span className="text-[9px] text-muted-foreground/50 tabular-nums">{totalSeated}/143 seated</span>
          {unseated.length > 0 && (
            <span className="text-[8px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400">
              {unseated.reduce((s, g) => s + g.size, 0)} unseated
            </span>
          )}
        </div>
      </div>

      <div className="flex gap-2 flex-1 min-h-0 overflow-hidden">
        <div className="flex-1 min-w-0 overflow-hidden">
          <div className="grid grid-cols-3 gap-1 place-items-center py-0.5">
            {SEATING_TABLES.map((t, i) => {
              const pct = Math.round((t.filled / t.capacity) * 100)
              const isFull = t.filled >= t.capacity
              return (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: i * 0.03 }}
                  className="flex flex-col items-center gap-0.5 rounded-xl p-1.5"
                >
                  <MiniTableSVG capacity={t.capacity} filled={t.filled} isHighlighted={false} />
                  <div className="flex flex-col items-center gap-0.5 max-w-[72px]">
                    <span className="text-[8px] font-bold text-foreground/80 leading-tight text-center line-clamp-2">{t.label}</span>
                    <span className={`text-[8px] tabular-nums font-medium ${isFull ? "text-muted-foreground/40" : "text-muted-foreground/50"}`}>
                      {t.filled}/{t.capacity}
                      {isFull && <span className="ml-0.5 text-[7px] font-bold uppercase opacity-60">full</span>}
                    </span>
                    <div className="w-8 h-0.5 rounded-full bg-border/50 overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-300 ${isFull ? "bg-foreground/30" : "bg-foreground/40"}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        <div className="w-px bg-border/60 shrink-0" />

        <div className="w-[90px] shrink-0 flex flex-col gap-1.5">
          <span className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground/60">
            Unseated ({unseated.reduce((s, g) => s + g.size, 0)})
          </span>
          <div className="flex flex-col gap-1 overflow-hidden flex-1">
            <AnimatePresence>
              {unseated.map((g) => (
                <motion.div
                  key={g.id}
                  layout
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={
                    droppedId === g.id
                      ? { opacity: 0, scale: 0.4, y: -10, filter: "blur(3px)", transition: { duration: 0.22 } }
                      : { opacity: 0, x: 10, transition: { duration: 0.18 } }
                  }
                  transition={{ duration: 0.2 }}
                  className="flex flex-col gap-0.5 px-2 py-1.5 rounded-lg border border-border bg-card shadow-sm select-none"
                >
                  <span className="text-[9px] font-semibold text-foreground/85 leading-none truncate">{g.name}</span>
                  <span className="text-[8px] text-muted-foreground/60 font-medium leading-none tabular-nums">{g.size} {g.size === 1 ? "person" : "people"}</span>
                </motion.div>
              ))}
            </AnimatePresence>
            {unseated.length === 0 && (
              <motion.p
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-[9px] text-emerald-500 font-semibold pt-1"
              >
                All seated!
              </motion.p>
            )}
          </div>
          <p className="text-[8px] text-muted-foreground/40 leading-snug shrink-0">Auto-assigning…</p>
        </div>
      </div>
    </motion.div>
  )
}

// ─── Device Shell ─────────────────────────────────────────────────────────────

function DeviceShell({ activeTab }: { activeTab: TabKey }) {
  return (
    <div className="relative w-full h-full">
      <div
        className="relative w-full h-full rounded-[2.5rem] overflow-hidden"
        style={{
          background: "linear-gradient(145deg, #1a1a2e 0%, #16213e 40%, #0f3460 100%)",
          boxShadow:
            "0 0 0 1.5px rgba(255,255,255,0.10), " +
            "0 30px 80px rgba(0,0,0,0.55), " +
            "0 8px 20px rgba(0,0,0,0.35), " +
            "inset 0 1px 0 rgba(255,255,255,0.12), " +
            "inset 0 -1px 0 rgba(0,0,0,0.3)",
        }}
      >
        <div className="absolute top-0 left-0 right-0 h-6 z-20 flex items-center justify-center">
          <div className="w-12 h-1.5 rounded-full bg-black/60 flex items-center justify-center gap-2">
            <div className="w-1 h-1 rounded-full bg-slate-700" />
          </div>
        </div>

        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20">
          <div className="w-24 h-1 rounded-full bg-white/20" />
        </div>

        <div
          className="absolute inset-[6px] rounded-[2rem] overflow-hidden"
          style={{ boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.5)" }}
        >
          <div className="w-full h-full bg-background flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/60 bg-card/80 backdrop-blur-sm shrink-0">
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded-md bg-primary flex items-center justify-center">
                  <Building2 className="h-3 w-3 text-primary-foreground" />
                </div>
                <span className="font-bold text-[12px] tracking-tight">FeteOS</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] text-muted-foreground/60">Chapman Wedding — Jun 14, 2026</span>
                <div className="h-5 w-5 rounded-full bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center">
                  <span className="text-[8px] font-bold text-indigo-600 dark:text-indigo-400">EC</span>
                </div>
              </div>
            </div>

            <div className="flex flex-1 min-h-0 overflow-hidden">
              <div className="w-[110px] border-r border-border/60 bg-muted/20 flex flex-col py-3 px-2 gap-0.5 shrink-0">
                <p className="text-[8px] font-semibold uppercase tracking-widest text-muted-foreground/50 px-2 mb-1.5">Main Menu</p>

                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon
                  const isActive = activeTab === item.tab
                  return (
                    <div
                      key={item.tab}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${isActive ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground"}`}
                    >
                      <Icon size={12} className="shrink-0" />
                      {item.label}
                    </div>
                  )
                })}

                <div className="my-1.5 h-px bg-border/60 mx-1" />

                {NAV_PASSIVE.map((item) => {
                  const Icon = item.icon
                  return (
                    <div
                      key={item.label}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] font-medium text-muted-foreground/50"
                    >
                      <Icon size={12} className="shrink-0" />
                      {item.label}
                    </div>
                  )
                })}

                <div className="mt-auto pt-2 border-t border-border/40">
                  <div className="px-2 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <p className="text-[8px] font-semibold text-emerald-600 dark:text-emerald-400 leading-snug">● 143 confirmed</p>
                    <p className="text-[8px] text-muted-foreground/60 leading-snug">95.3% rate</p>
                  </div>
                </div>
              </div>

              <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
                <div className="px-4 py-2 border-b border-border/40 bg-card/40 shrink-0 flex items-center justify-between">
                  <div>
                    <h2 className="text-[13px] font-bold tracking-tight capitalize">
                      {activeTab === "overview" ? "Dashboard Overview" : activeTab === "guests" ? "Guest Management" : "Seating Plan"}
                    </h2>
                    <p className="text-[9px] text-muted-foreground/60">
                      {activeTab === "overview" ? "Chapman Wedding · Jun 14, 2026" : activeTab === "guests" ? "150 invited · 143 attending · 6 pending" : "12 tables · 134/143 guests seated"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-card border border-border/60">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-[9px] font-semibold text-emerald-600 dark:text-emerald-400">Live</span>
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-hidden p-3">
                  <AnimatePresence mode="wait">
                    {activeTab === "overview" && (
                      <motion.div key="overview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="h-full">
                        <MiniOverviewTab />
                      </motion.div>
                    )}
                    {activeTab === "guests" && (
                      <motion.div key="guests" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="h-full">
                        <MiniGuestsTab />
                      </motion.div>
                    )}
                    {activeTab === "seating" && (
                      <motion.div key="seating" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="h-full">
                        <MiniSeatingTab />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>

          <div
            className="pointer-events-none absolute inset-0 rounded-[2rem]"
            style={{
              background: "linear-gradient(135deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.04) 30%, transparent 60%)",
              zIndex: 10,
            }}
          />
        </div>
      </div>

      <div
        className="absolute right-[-3px] top-1/4 w-1 h-10 rounded-r-sm"
        style={{ background: "linear-gradient(180deg, #2a2a3e, #1a1a2e)" }}
      />
      <div
        className="absolute left-[-3px] top-[28%] w-1 h-7 rounded-l-sm"
        style={{ background: "linear-gradient(180deg, #2a2a3e, #1a1a2e)" }}
      />
      <div
        className="absolute left-[-3px] top-[38%] w-1 h-7 rounded-l-sm"
        style={{ background: "linear-gradient(180deg, #2a2a3e, #1a1a2e)" }}
      />
    </div>
  )
}

// ─── Progress Dots ────────────────────────────────────────────────────────────

function ScrollProgressDots({ activeTab }: { activeTab: TabKey }) {
  const tabs: { key: TabKey; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "guests",   label: "Guests"   },
    { key: "seating",  label: "Seating"  },
  ]
  const activeIdx = tabs.findIndex((t) => t.key === activeTab)

  return (
    <div className="flex flex-col gap-4">
      {tabs.map((t, i) => {
        const isActive = activeTab === t.key
        const isPast = i < activeIdx
        return (
          <div key={t.key} className="flex items-center gap-3">
            <div className={`relative w-3 h-3 rounded-full transition-all duration-500 ${isActive ? "bg-primary scale-125 shadow-[0_0_12px_rgba(99,102,241,0.5)]" : isPast ? "bg-primary/40" : "bg-border"}`}>
              {isActive && (
                <motion.div
                  className="absolute inset-0 rounded-full bg-primary/30"
                  animate={{ scale: [1, 2, 1], opacity: [0.6, 0, 0.6] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
              )}
            </div>
            <p className={`text-xs font-semibold transition-colors ${isActive ? "text-foreground" : isPast ? "text-muted-foreground/50" : "text-muted-foreground/30"}`}>{t.label}</p>
          </div>
        )
      })}
    </div>
  )
}

// ─── Main Export ──────────────────────────────────────────────────────────────

const TABS: TabKey[] = ["overview", "guests", "seating"]

export function DeviceShowreel() {
  const [activeTab, setActiveTab] = useState<TabKey>("overview")

  const TAB_META: Record<TabKey, { label: string; desc: string; color: string }> = {
    overview: {
      label: "Dashboard Overview",
      desc: "Every metric at a glance — RSVPs, meals, seating, hotels & shuttles. Mission control for your event.",
      color: "from-indigo-500/20 to-violet-500/10",
    },
    guests: {
      label: "Guest Management",
      desc: "Full CRM with dietary needs, family groups, and logistics all in one searchable, filterable list.",
      color: "from-sky-500/20 to-cyan-500/10",
    },
    seating: {
      label: "Drag & Drop Seating",
      desc: "Visual table planner with live occupancy tracking. Drag unseated guests directly onto any table.",
      color: "from-emerald-500/20 to-teal-500/10",
    },
  }

  const meta = TAB_META[activeTab]

    return (
      <div className="relative py-24 overflow-hidden">
        {/* Background */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-background" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[700px] w-[900px] rounded-full bg-primary/5 blur-[150px]" />
          <div className="absolute top-1/4 left-1/4 h-[400px] w-[400px] rounded-full bg-violet-500/4 blur-[100px]" />
          <div className="absolute bottom-1/4 right-1/4 h-[350px] w-[350px] rounded-full bg-sky-500/4 blur-[100px]" />
          <div
            className="absolute inset-0 opacity-40"
            style={{
              backgroundImage: "radial-gradient(circle, hsl(var(--foreground)/0.06) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />
        </div>

        {/* Content */}
        <div className="relative h-full flex items-center justify-center z-10">
          <div className="container mx-auto px-6 lg:px-10 w-full max-w-7xl">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.7fr] gap-10 xl:gap-16 items-center">

              {/* Left: copy */}
              <div className="flex flex-col gap-8 order-2 lg:order-1">
                <div>
                  <div className="inline-flex items-center rounded-full border border-border bg-muted/60 px-4 py-1.5 mb-5">
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Product Showreel</span>
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                    See the Platform
                    <br />
                    <span className="text-muted-foreground/60">in Action</span>
                  </h2>
                  <p className="mt-4 text-muted-foreground leading-relaxed max-w-md">
                    Scroll down to explore each module. Every screen you see is the real interface — no mockup images.
                  </p>
                </div>

                {/* Active tab info card */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, x: -20, scale: 0.97 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 20, scale: 0.97 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className={`rounded-2xl border border-border bg-gradient-to-br ${meta.color} p-6 backdrop-blur-sm`}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70 mb-2">Currently Viewing</p>
                    <h3 className="text-xl font-bold mb-2">{meta.label}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{meta.desc}</p>
                  </motion.div>
                </AnimatePresence>

                {/* Progress dots */}
                <div className="relative pl-1">
                  <ScrollProgressDots activeTab={activeTab} />
                </div>
              </div>

              {/* Right: Device */}
              <div className="order-1 lg:order-2 flex items-center justify-center">
                <div className="w-full max-w-[700px]">
                  <div className="relative w-full" style={{ paddingBottom: "75%" }}>
                    <div className="absolute inset-0">
                      <div
                        className="absolute inset-[-20px] rounded-[3rem] pointer-events-none"
                        style={{
                          background: "radial-gradient(ellipse at center, rgba(99,102,241,0.15) 0%, transparent 70%)",
                          filter: "blur(20px)",
                        }}
                      />
                      <DeviceShell activeTab={activeTab} />
                      <div className="absolute inset-0 z-50 cursor-default" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

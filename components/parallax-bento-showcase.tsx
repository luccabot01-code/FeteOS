"use client"

import React, { useRef, useEffect, useState } from "react"
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  AnimatePresence,
} from "framer-motion"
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
  Play,
  Pause,
} from "lucide-react"

// ─── Spring config ────────────────────────────────────────────────────────────
const SPRING = { stiffness: 80, damping: 25, mass: 0.6 }

// ─── DATA ─────────────────────────────────────────────────────────────────────

const METRICS = [
  { label: "RSVP Status",     value: "143/150", sub: "Confirmed",          badge: null },
  { label: "Meal Selections", value: "143",     sub: "Total Meals Locked", badge: null },
  { label: "Seating Plan",    value: "134/143", sub: "Seated",             badge: { label: "9 Unseated", color: "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400" } },
  { label: "Hotel Blocks",    value: "57/70",   sub: "Rooms Booked",       badge: null },
  { label: "Shuttle",         value: "54",      sub: "Passengers",         badge: null },
  { label: "Pending RSVPs",   value: "6",       sub: "Awaiting Response",  badge: null },
]

const CRITICAL_ACTIONS = [
  {
    icon: Armchair,
    iconBg: "bg-amber-100 dark:bg-amber-500/10 text-amber-600",
    title: "9 confirmed guests need table assignments",
    desc: "Seating chart must be finalized in 3 days",
    action: "Resolve in Seating",
  },
  {
    icon: Building2,
    iconBg: "bg-indigo-100 dark:bg-indigo-500/10 text-indigo-600",
    title: "Ritz-Carlton block is 90% full",
    desc: "Only 5 rooms remaining — guests may need alternative",
    action: "Manage Inventory",
  },
  {
    icon: Bus,
    iconBg: "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600",
    title: "Shuttle Route B exceeding capacity",
    desc: "22/20 passengers — 2 guests over capacity",
    action: "View Route B",
  },
]

const SEATING_TABLES = [
  { id: "t1",  label: "VIP Table 1",        capacity: 10, filled: 10 },
  { id: "t2",  label: "Groom Family",        capacity: 12, filled: 12 },
  { id: "t3",  label: "Bride Family",        capacity: 10, filled:  8 },
  { id: "t4",  label: "Groom Uni",           capacity: 12, filled: 10 },
  { id: "t5",  label: "Bride HS",            capacity: 12, filled: 12 },
  { id: "t6",  label: "Work Colleagues",     capacity: 10, filled:  8 },
  { id: "t7",  label: "Groom HS",            capacity: 10, filled: 10 },
  { id: "t8",  label: "International",       capacity: 12, filled: 12 },
]

const UNSEATED_INIT = [
  { id: "g1", name: "Ahmet Yılmaz",    size: 3 },
  { id: "g2", name: "Elena Rodriguez", size: 2 },
  { id: "g3", name: "James Holt",      size: 1 },
  { id: "g4", name: "Michael Scott",   size: 1 },
]

const SONGS = [
  { title: "Blinding Lights",        artist: "The Weeknd",        blocked: true  },
  { title: "Shape of You",           artist: "Ed Sheeran",        blocked: false },
  { title: "Levitating",             artist: "Dua Lipa",          blocked: false },
  { title: "Baby Shark",             artist: "Pinkfong",          blocked: true  },
  { title: "Gangnam Style",          artist: "PSY",               blocked: true  },
  { title: "Can't Stop the Feeling", artist: "Justin Timberlake", blocked: false },
  { title: "Uptown Funk",            artist: "Bruno Mars",        blocked: false },
  { title: "Old Town Road",          artist: "Lil Nas X",         blocked: true  },
  { title: "Watermelon Sugar",       artist: "Harry Styles",      blocked: false },
  { title: "Stay",                   artist: "Justin Bieber",     blocked: false },
  { title: "Butter",                 artist: "BTS",               blocked: true  },
  { title: "Peaches",                artist: "Justin Bieber",     blocked: false },
]

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Overview",  tab: "overview"  },
  { icon: Users,           label: "Guests",    tab: "guests"    },
  { icon: TableProperties, label: "Seating",   tab: "seating"   },
]
const NAV_PASSIVE = [
  { icon: Building2,  label: "Hotels"    },
  { icon: MapPin,     label: "Shuttles"  },
  { icon: Music2,     label: "Songs"     },
  { icon: TrendingUp, label: "Analytics" },
]

// ─── Mini Table SVG ───────────────────────────────────────────────────────────

function MiniTableSVG({ capacity, filled }: { capacity: number; filled: number }) {
  const W = 60, H = 50, TABLE_W = 30, TABLE_H = 16
  const TABLE_X = (W - TABLE_W) / 2, TABLE_Y = (H - TABLE_H) / 2, TR = 3
  const topCount = Math.ceil(capacity / 2), bottomCount = Math.floor(capacity / 2)
  const SEAT_R = 3
  const seats: { cx: number; cy: number; idx: number }[] = []
  const topGap = TABLE_W / (topCount + 1)
  for (let i = 0; i < topCount; i++) seats.push({ cx: TABLE_X + topGap * (i + 1), cy: TABLE_Y - SEAT_R - 2, idx: i })
  const botGap = TABLE_W / (bottomCount + 1)
  for (let i = 0; i < bottomCount; i++) seats.push({ cx: TABLE_X + botGap * (i + 1), cy: TABLE_Y + TABLE_H + SEAT_R + 2, idx: topCount + i })

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none">
      <rect x={TABLE_X} y={TABLE_Y} width={TABLE_W} height={TABLE_H} rx={TR} fill="rgba(255,255,255,0.07)" stroke="#e2e8f0" strokeWidth="1" />
      {seats.map((s) => {
        const isSeated = s.idx < filled
        return (
          <circle key={s.idx} cx={s.cx} cy={s.cy} r={SEAT_R}
            fill={isSeated ? "#6366f1" : "transparent"}
            stroke={isSeated ? "#6366f1" : "#e2e8f0"}
            strokeWidth="0.8" opacity={isSeated ? 1 : 0.3}
          />
        )
      })}
    </svg>
  )
}

// ─── CARD A: Logistics / Shuttle ──────────────────────────────────────────────

function CardA({ sectionRef }: { sectionRef: React.RefObject<HTMLElement | null> }) {
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "end start"] })

  const rawShuttleY = useTransform(scrollYProgress, [0, 1], [40, -60])
  const shuttleY = useSpring(rawShuttleY, SPRING)

  const rawAlertY = useTransform(scrollYProgress, [0, 1], [20, -20])
  const alertY = useSpring(rawAlertY, SPRING)

  const [pulse, setPulse] = useState(false)
  useEffect(() => {
    const t = setInterval(() => setPulse((p) => !p), 2000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="relative h-full rounded-3xl overflow-hidden border border-white/20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-2xl flex flex-col">
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-blue-500/5 pointer-events-none" />

      {/* Header */}
      <div className="relative z-10 px-5 pt-5 pb-3 border-b border-border/40 shrink-0">
        <div className="flex items-center gap-2 mb-1">
          <div className="h-6 w-6 rounded-lg bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center">
            <Bus className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">Logistics</span>
        </div>
        <h3 className="text-lg font-bold leading-snug">Shuttle Manifest</h3>
        <p className="text-xs text-muted-foreground mt-0.5">Route B — 22/20 pax</p>
      </div>

      {/* Static metrics */}
      <div className="relative z-10 px-5 pt-4 pb-2 grid grid-cols-2 gap-2 shrink-0">
        {METRICS.slice(0, 2).map((m) => (
          <div key={m.label} className="rounded-xl border border-border bg-muted/30 p-2.5 flex flex-col gap-0.5">
            <p className="text-[9px] text-muted-foreground/60 font-medium uppercase tracking-wider leading-none mb-0.5">{m.label}</p>
            <p className="text-sm font-extrabold tracking-tight leading-none">{m.value}</p>
            <p className="text-[9px] text-muted-foreground leading-none mt-0.5">{m.sub}</p>
          </div>
        ))}
      </div>

      {/* Floating shuttle manifest card */}
      <div className="flex-1 relative px-5 pt-2 pb-5 overflow-hidden">
        <motion.div style={{ y: shuttleY }} className="relative z-20 drop-shadow-2xl">
          <div className="rounded-2xl border border-emerald-500/30 bg-white dark:bg-slate-800 shadow-xl p-3.5">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full transition-colors duration-700 ${pulse ? "bg-emerald-400" : "bg-emerald-300"}`} />
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">Route B — Live</span>
              </div>
              <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600">
                +2 over cap.
              </span>
            </div>
            <div className="space-y-1.5">
              {[
                { name: "Marriott Lobby",   pax: 8, time: "17:30" },
                { name: "Ritz-Carlton",     pax: 7, time: "17:45" },
                { name: "Airport Terminal", pax: 7, time: "18:00" },
              ].map((stop) => (
                <div key={stop.name} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-muted/40">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-2.5 w-2.5 text-muted-foreground/50 shrink-0" />
                    <span className="text-[10px] font-medium text-foreground/80">{stop.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] text-muted-foreground/60">{stop.time}</span>
                    <span className="text-[9px] font-bold text-foreground/70">{stop.pax} pax</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Alert card - slower parallax */}
        <motion.div style={{ y: alertY }} className="relative z-10 mt-3 drop-shadow-md">
          <div className="rounded-xl border border-border bg-card/60 backdrop-blur-sm p-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                <Armchair className="h-3.5 w-3.5 text-amber-600" />
              </div>
              <div>
                <p className="text-[10px] font-semibold text-foreground/90">9 guests need seating</p>
                <p className="text-[9px] text-muted-foreground/60">Finalize in 3 days</p>
              </div>
            </div>
            <ArrowRight className="h-3 w-3 text-muted-foreground/40 shrink-0" />
          </div>
        </motion.div>
      </div>
    </div>
  )
}

// ─── CARD B: Seating / Tablet 3D ─────────────────────────────────────────────

function CardB({ sectionRef }: { sectionRef: React.RefObject<HTMLElement | null> }) {
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "end start"] })

  const rawRotateX = useTransform(scrollYProgress, [0, 0.5, 1], [6, 0, -6])
  const rawRotateY = useTransform(scrollYProgress, [0, 1], [-3, 3])
  const rotateX = useSpring(rawRotateX, SPRING)
  const rotateY = useSpring(rawRotateY, SPRING)

  const rawTabletY = useTransform(scrollYProgress, [0, 1], [20, -20])
  const tabletY = useSpring(rawTabletY, SPRING)

  // Guest card flies in from right-bottom at different velocity
  const rawGuestY = useTransform(scrollYProgress, [0, 0.5, 1], [60, 0, -30])
  const rawGuestX = useTransform(scrollYProgress, [0, 0.5, 1], [30, 0, -10])
  const guestY = useSpring(rawGuestY, SPRING)
  const guestX = useSpring(rawGuestX, SPRING)

  const [unseated, setUnseated] = useState(UNSEATED_INIT)
  useEffect(() => {
    if (unseated.length === 0) return
    const timer = setTimeout(() => {
      const first = unseated[0]
      setTimeout(() => setUnseated((prev) => prev.filter((g) => g.id !== first.id)), 400)
    }, 2200)
    return () => clearTimeout(timer)
  }, [unseated])

  return (
    <div className="relative h-full rounded-3xl overflow-hidden border border-white/20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-2xl flex flex-col">
      <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-indigo-500/5 pointer-events-none" />

      {/* Header */}
      <div className="relative z-10 px-5 pt-5 pb-3 border-b border-border/40 shrink-0">
        <div className="flex items-center gap-2 mb-1">
          <div className="h-6 w-6 rounded-lg bg-violet-500/15 border border-violet-500/20 flex items-center justify-center">
            <TableProperties className="h-3.5 w-3.5 text-violet-600" />
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">Seating</span>
        </div>
        <h3 className="text-lg font-bold leading-snug">Drag & Drop Planner</h3>
        <p className="text-xs text-muted-foreground mt-0.5">12 tables · 134/143 seated</p>
      </div>

      {/* Tablet with 3D tilt */}
      <div className="flex-1 relative px-4 pt-4 pb-4 overflow-hidden">
        <motion.div
          style={{ y: tabletY, rotateX, rotateY, transformPerspective: 900 }}
          className="drop-shadow-2xl"
        >
          <div
            className="rounded-[1.5rem] overflow-hidden"
            style={{
              background: "linear-gradient(145deg, #1a1a2e 0%, #16213e 40%, #0f3460 100%)",
              boxShadow: "0 0 0 1px rgba(255,255,255,0.08), 0 20px 50px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.1)",
            }}
          >
            {/* Top bar */}
            <div className="flex items-center justify-center py-1.5">
              <div className="w-8 h-1 rounded-full bg-black/50" />
            </div>

            {/* Screen */}
            <div className="mx-1.5 mb-1.5 rounded-xl overflow-hidden bg-background">
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-border/60 bg-card/80">
                <div className="flex items-center gap-1.5">
                  <div className="h-4 w-4 rounded-md bg-primary flex items-center justify-center">
                    <Building2 className="h-2.5 w-2.5 text-primary-foreground" />
                  </div>
                  <span className="font-bold text-[10px]">FeteOS</span>
                </div>
                <span className="text-[8px] text-muted-foreground/60">Seating Plan</span>
              </div>
              <div className="p-2 grid grid-cols-4 gap-0.5">
                {SEATING_TABLES.map((t) => (
                  <div key={t.id} className="flex flex-col items-center py-0.5">
                    <MiniTableSVG capacity={t.capacity} filled={t.filled} />
                    <span className="text-[6px] font-medium text-muted-foreground/60 text-center leading-tight mt-0.5 truncate w-full px-0.5">{t.label}</span>
                    <span className="text-[6px] text-muted-foreground/40">{t.filled}/{t.capacity}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* James Holt guest card — flies in with different velocity */}
        <motion.div
          style={{ y: guestY, x: guestX }}
          className="absolute bottom-8 right-6 z-30 drop-shadow-2xl"
        >
          <div className="rounded-2xl border border-violet-500/30 bg-white dark:bg-slate-800 shadow-2xl p-2.5 w-40">
            <div className="flex items-center gap-1.5 mb-1.5">
              <div className="w-6 h-6 rounded-full bg-slate-700 flex items-center justify-center shrink-0">
                <span className="text-[8px] font-bold text-white">JH</span>
              </div>
              <div>
                <p className="text-[10px] font-bold leading-none">James Holt</p>
                <p className="text-[8px] text-muted-foreground/70 leading-none mt-0.5">Holt Family · +1</p>
              </div>
            </div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[8px] font-medium px-1.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600">Attending</span>
              <span className="text-[8px] text-muted-foreground/60">Filet Mignon</span>
            </div>
            <div className="px-2 py-1 rounded-lg bg-violet-500/10 border border-violet-500/20 text-center">
              <span className="text-[8px] font-semibold text-violet-600 dark:text-violet-400">Drop to assign →</span>
            </div>
          </div>
        </motion.div>

        {/* Unseated counter */}
        <div className="absolute bottom-6 left-6 z-10">
          <AnimatePresence mode="wait">
            {unseated.length > 0 ? (
              <motion.div
                key="unseated"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 backdrop-blur-sm"
              >
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                  {unseated.reduce((s, g) => s + g.size, 0)} unseated
                </span>
              </motion.div>
            ) : (
              <motion.div
                key="done"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 backdrop-blur-sm"
              >
                <span className="text-[10px] font-bold text-emerald-600">All seated!</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

// ─── CARD C: Song Blacklist ───────────────────────────────────────────────────

function CardC({ sectionRef }: { sectionRef: React.RefObject<HTMLElement | null> }) {
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "end start"] })

  const rawListY = useTransform(scrollYProgress, [0, 1], [0, -160])
  const listY = useSpring(rawListY, SPRING)

  const rawPhoneY = useTransform(scrollYProgress, [0, 1], [30, -30])
  const phoneY = useSpring(rawPhoneY, SPRING)

  const blockedCount = SONGS.filter((s) => s.blocked).length
  const allowedCount = SONGS.length - blockedCount

  return (
    <div className="relative h-full rounded-3xl overflow-hidden border border-white/20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-2xl flex flex-col">
      <div className="absolute inset-0 bg-gradient-to-br from-rose-500/5 via-transparent to-purple-500/5 pointer-events-none" />

      {/* Header */}
      <div className="relative z-10 px-5 pt-5 pb-3 border-b border-border/40 shrink-0">
        <div className="flex items-center gap-2 mb-1">
          <div className="h-6 w-6 rounded-lg bg-rose-500/15 border border-rose-500/20 flex items-center justify-center">
            <Music2 className="h-3.5 w-3.5 text-rose-600" />
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">DJ Briefing</span>
        </div>
        <h3 className="text-lg font-bold leading-snug">Song Blacklist</h3>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600">{blockedCount} blocked</span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600">{allowedCount} allowed</span>
        </div>
      </div>

      {/* Phone mockup */}
      <div className="flex-1 relative px-4 pt-4 pb-4 overflow-hidden flex items-start justify-center">
        <motion.div style={{ y: phoneY }} className="relative drop-shadow-2xl w-full max-w-[230px]">
          <div
            className="rounded-[2rem] overflow-hidden"
            style={{
              background: "linear-gradient(145deg, #1a1a2e 0%, #16213e 40%, #0f3460 100%)",
              boxShadow: "0 0 0 1px rgba(255,255,255,0.08), 0 20px 50px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.1)",
            }}
          >
            {/* Notch */}
            <div className="flex items-center justify-center py-2">
              <div className="w-16 h-1.5 rounded-full bg-black/60" />
            </div>

            {/* Screen */}
            <div className="mx-2 mb-2 rounded-2xl overflow-hidden bg-background" style={{ height: 260 }}>
              <div className="flex items-center justify-between px-3 py-2 border-b border-border/60 bg-card/80 sticky top-0 z-10">
                <span className="text-[10px] font-bold">DJ Blacklist</span>
                <span className="text-[8px] font-semibold px-1.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600">{blockedCount} blocked</span>
              </div>

              {/* Nested parallax song list */}
              <div className="overflow-hidden" style={{ height: 225 }}>
                <motion.div style={{ y: listY }}>
                  {SONGS.map((song, i) => (
                    <motion.div
                      key={song.title}
                      initial={{ opacity: 0, x: -6 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.25, delay: i * 0.03 }}
                      className={`flex items-center justify-between px-3 py-2 border-b border-border/40 last:border-0 ${song.blocked ? "bg-rose-500/3" : ""}`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 ${song.blocked ? "bg-rose-500/15" : "bg-muted/50"}`}>
                          {song.blocked
                            ? <span className="text-[8px] font-black text-rose-500">✕</span>
                            : <Play className="h-2.5 w-2.5 text-muted-foreground/40" />
                          }
                        </div>
                        <div className="min-w-0">
                          <p className={`text-[10px] font-semibold truncate leading-none ${song.blocked ? "text-rose-600/70 dark:text-rose-400/70 line-through" : "text-foreground/80"}`}>{song.title}</p>
                          <p className="text-[8px] text-muted-foreground/50 leading-none mt-0.5 truncate">{song.artist}</p>
                        </div>
                      </div>
                      {song.blocked && (
                        <span className="text-[7px] font-bold px-1 py-0.5 rounded bg-rose-500/10 text-rose-500 shrink-0 ml-1">BLOCKED</span>
                      )}
                    </motion.div>
                  ))}
                </motion.div>
              </div>
            </div>

            {/* Home indicator */}
            <div className="flex items-center justify-center py-1.5">
              <div className="w-16 h-1 rounded-full bg-white/20" />
            </div>
          </div>
        </motion.div>

        {/* Floating block button */}
        <div className="absolute bottom-6 right-5 z-20">
          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-rose-500 shadow-lg shadow-rose-500/30"
          >
            <Pause className="h-3 w-3 text-white" />
            <span className="text-[10px] font-bold text-white">Block Song</span>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

// ─── CARD FULL: Big Tablet Dashboard ─────────────────────────────────────────

function CardFull({ sectionRef }: { sectionRef: React.RefObject<HTMLElement | null> }) {
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "end start"] })

  const rawY = useTransform(scrollYProgress, [0, 1], [15, -15])
  const y = useSpring(rawY, SPRING)

  const rawRotateX = useTransform(scrollYProgress, [0, 0.5, 1], [3, 0, -3])
  const rotateX = useSpring(rawRotateX, SPRING)

  return (
    <motion.div
      style={{ y, rotateX, transformPerspective: 1400 }}
      className="relative w-full drop-shadow-2xl"
    >
      {/* Tablet shell */}
      <div
        className="relative w-full rounded-[2.5rem] overflow-hidden"
        style={{
          paddingBottom: "60%",
          background: "linear-gradient(145deg, #1a1a2e 0%, #16213e 40%, #0f3460 100%)",
          boxShadow:
            "0 0 0 1.5px rgba(255,255,255,0.10), " +
            "0 40px 100px rgba(0,0,0,0.6), " +
            "0 10px 30px rgba(0,0,0,0.35), " +
            "inset 0 1px 0 rgba(255,255,255,0.12), " +
            "inset 0 -1px 0 rgba(0,0,0,0.3)",
        }}
      >
        {/* Camera bar */}
        <div className="absolute top-0 left-0 right-0 h-7 z-20 flex items-center justify-center">
          <div className="w-14 h-2 rounded-full bg-black/60 flex items-center justify-center">
            <div className="w-1 h-1 rounded-full bg-slate-700" />
          </div>
        </div>
        {/* Home bar */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20">
          <div className="w-28 h-1 rounded-full bg-white/20" />
        </div>
        {/* Hardware buttons */}
        <div className="absolute right-[-3px] top-1/4 w-1.5 h-12 rounded-r-sm" style={{ background: "linear-gradient(180deg, #2a2a3e, #1a1a2e)" }} />
        <div className="absolute left-[-3px] top-[28%] w-1.5 h-8 rounded-l-sm" style={{ background: "linear-gradient(180deg, #2a2a3e, #1a1a2e)" }} />
        <div className="absolute left-[-3px] top-[38%] w-1.5 h-8 rounded-l-sm" style={{ background: "linear-gradient(180deg, #2a2a3e, #1a1a2e)" }} />

        {/* Screen */}
        <div className="absolute inset-[6px] rounded-[2rem] overflow-hidden" style={{ boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.5)" }}>
          <div className="w-full h-full bg-background flex flex-col overflow-hidden">
            {/* Top bar */}
            <div className="flex items-center justify-between px-5 py-2.5 border-b border-border/60 bg-card/80 backdrop-blur-sm shrink-0">
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded-md bg-primary flex items-center justify-center">
                  <Building2 className="h-3 w-3 text-primary-foreground" />
                </div>
                <span className="font-bold text-[13px] tracking-tight">FeteOS</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] text-muted-foreground/60 hidden sm:block">Chapman Wedding — Jun 14, 2026</span>
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-card border border-border/60">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[9px] font-semibold text-emerald-600 dark:text-emerald-400">Live</span>
                </div>
                <div className="h-5 w-5 rounded-full bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center">
                  <span className="text-[8px] font-bold text-indigo-600 dark:text-indigo-400">EC</span>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="flex flex-1 min-h-0 overflow-hidden">
              {/* Sidebar */}
              <div className="w-[110px] border-r border-border/60 bg-muted/20 flex flex-col py-2.5 px-1.5 gap-0.5 shrink-0">
                <p className="text-[7px] font-semibold uppercase tracking-widest text-muted-foreground/50 px-1.5 mb-1">Main Menu</p>
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon
                  const isActive = item.tab === "overview"
                  return (
                    <div key={item.tab} className={`flex items-center gap-1.5 px-1.5 py-1.5 rounded-lg text-[10px] font-medium ${isActive ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground"}`}>
                      <Icon size={11} className="shrink-0" />
                      {item.label}
                    </div>
                  )
                })}
                <div className="my-1 h-px bg-border/60 mx-1" />
                {NAV_PASSIVE.map((item) => {
                  const Icon = item.icon
                  return (
                    <div key={item.label} className="flex items-center gap-1.5 px-1.5 py-1.5 rounded-lg text-[10px] font-medium text-muted-foreground/40">
                      <Icon size={11} className="shrink-0" />
                      {item.label}
                    </div>
                  )
                })}
                <div className="mt-auto pt-2 border-t border-border/40 px-1">
                  <div className="px-1.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <p className="text-[7px] font-semibold text-emerald-600 dark:text-emerald-400 leading-snug">● 143 confirmed</p>
                    <p className="text-[7px] text-muted-foreground/60 leading-snug">95.3% rate</p>
                  </div>
                </div>
              </div>

              {/* Main content */}
              <div className="flex-1 min-w-0 p-3 overflow-auto">
                <div className="mb-2.5 flex items-center justify-between">
                  <div>
                    <h2 className="text-[12px] font-bold tracking-tight">Dashboard Overview</h2>
                    <p className="text-[9px] text-muted-foreground/60">Chapman Wedding · Jun 14, 2026</p>
                  </div>
                </div>

                {/* Metrics grid */}
                <div className="grid grid-cols-3 gap-1.5 mb-2.5">
                  {METRICS.map((m) => (
                    <div key={m.label} className="rounded-xl border border-border bg-background/70 p-2 flex flex-col gap-0.5">
                      <p className="text-[7px] text-muted-foreground/70 font-medium uppercase tracking-wider leading-none mb-0.5">{m.label}</p>
                      <p className="text-[13px] font-extrabold tracking-tight leading-none">{m.value}</p>
                      <p className="text-[7px] text-muted-foreground leading-none mt-0.5">{m.sub}</p>
                      {m.badge && (
                        <span className={`inline-flex items-center mt-1 text-[6px] font-semibold border rounded-full px-1.5 py-0.5 leading-none w-fit ${m.badge.color}`}>{m.badge.label}</span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Critical actions */}
                <div className="rounded-xl border border-border bg-background/60 overflow-hidden">
                  <div className="px-3 py-1.5 border-b border-border/60 flex items-center justify-between bg-muted/20">
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-pulse" />
                      <span className="text-[8px] font-semibold uppercase tracking-widest text-muted-foreground/70">Critical Action Items</span>
                    </div>
                    <span className="text-[7px] font-bold px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400">3 urgent</span>
                  </div>
                  <div className="flex flex-col divide-y divide-border/40">
                    {CRITICAL_ACTIONS.map((item, i) => {
                      const Icon = item.icon
                      return (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.3, delay: i * 0.08 }}
                          className="flex items-center gap-2.5 px-3 py-2"
                        >
                          <div className={`flex items-center justify-center w-6 h-6 rounded-full shrink-0 ${item.iconBg}`}>
                            <Icon size={11} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[9px] font-semibold text-foreground/90 leading-snug">{item.title}</p>
                            <p className="text-[7px] text-muted-foreground/60 mt-0.5 leading-snug">{item.desc}</p>
                          </div>
                          <div className="shrink-0 inline-flex items-center gap-1 text-[7px] font-medium px-1.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                            {item.action}
                            <ArrowRight className="h-2 w-2 shrink-0" />
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Glass sheen */}
          <div className="pointer-events-none absolute inset-0 rounded-[2rem]" style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.06) 0%, transparent 50%)", zIndex: 10 }} />
        </div>
      </div>
    </motion.div>
  )
}

// ─── MAIN EXPORT ──────────────────────────────────────────────────────────────

export function ParallaxBentoShowcase() {
  const sectionRef = useRef<HTMLElement>(null)

  return (
    <section ref={sectionRef} className="relative py-28 overflow-hidden">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-background" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[800px] w-[1000px] rounded-full bg-primary/5 blur-[150px]" />
        <div className="absolute top-1/4 left-1/4 h-[400px] w-[400px] rounded-full bg-violet-500/4 blur-[100px]" />
        <div className="absolute bottom-1/4 right-1/4 h-[350px] w-[350px] rounded-full bg-rose-500/4 blur-[100px]" />
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: "radial-gradient(circle, hsl(var(--foreground)/0.06) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
      </div>

      <div className="relative z-10 container mx-auto px-4 sm:px-6">
        {/* Section header */}
        <div className="text-center mb-16 max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="inline-flex items-center justify-center rounded-full border border-border bg-muted/60 px-5 py-1.5 mb-6">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Platform Preview</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              Every module,
              <br />
              <span className="text-muted-foreground/60">built for planners</span>
            </h2>
            <p className="mt-4 text-muted-foreground leading-relaxed">
              Real screens. Real data. Logistics, seating, and DJ briefing — all in one command center.
            </p>
          </motion.div>
        </div>

        {/* Bento grid */}
        <div className="flex flex-col gap-5 max-w-6xl mx-auto">

          {/* Top row: 3 equal cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[CardA, CardB, CardC].map((Card, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: i * 0.1 }}
                className="h-[520px]"
              >
                <Card sectionRef={sectionRef} />
              </motion.div>
            ))}
          </div>

          {/* Bottom row: full-width tablet */}
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
            className="rounded-3xl border border-white/20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-2xl p-8 overflow-hidden"
          >
            <div className="flex flex-col lg:flex-row items-center gap-10">
              {/* Left copy */}
              <div className="lg:w-60 shrink-0 flex flex-col gap-4">
                <div className="inline-flex items-center rounded-full border border-border bg-muted/60 px-3 py-1.5 w-fit">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Command Center</span>
                </div>
                <h3 className="text-2xl font-bold leading-snug">Full Dashboard, One Screen</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Every metric, action item, and live update — exactly where you need it. No switching apps, no spreadsheets.
                </p>
                <div className="space-y-2">
                  {[
                    { color: "bg-emerald-400", label: "143/150 RSVPs confirmed" },
                    { color: "bg-amber-400",   label: "9 unseated guests flagged" },
                    { color: "bg-blue-400",    label: "Shuttle Route B overflow alert" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2.5">
                      <span className={`h-2 w-2 rounded-full shrink-0 ${item.color}`} />
                      <span className="text-xs text-foreground/70">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tablet */}
              <div className="flex-1 w-full min-w-0 relative">
                <div
                  className="absolute inset-0 rounded-[3rem] pointer-events-none"
                  style={{ background: "radial-gradient(ellipse at center, rgba(99,102,241,0.10) 0%, transparent 70%)", filter: "blur(30px)" }}
                />
                <CardFull sectionRef={sectionRef} />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

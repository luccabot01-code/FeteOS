"use client"

import React, { useEffect, useRef, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { motion, useInView, useScroll, useTransform, useMotionValue, useMotionTemplate, Variants } from "framer-motion"
import {
  Users,
  ChefHat,
  MapPin,
  LayoutGrid,
  CheckCircle,
  ArrowRight,
  Building2,
  TableProperties,
  MessageSquareX,
  AlertTriangle,
  X,
  FileSpreadsheet,
  MessageCircleOff,
  StickyNote,
  MousePointerClick,
  Settings,
  Share2,
  BarChart3,
  Bus,
  BedDouble,
  Music2,
  BarChart2,
  UserCheck,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { ThemeToggle } from "@/components/theme-toggle"
import { useTheme } from "next-themes"
import { ParallaxBentoShowcase } from "@/components/parallax-bento-showcase"

// ─── Variants ──────────────────────────────────────────────────────────────

const navVariants: Variants = {
  hidden: { opacity: 0, y: -20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.4, 0, 0.2, 1] } },
}

// ─── Floating particles ──────────────────────────────────────────────────

type Particle = { id: number; x: number; y: number; size: number; duration: number; delay: number }

function FloatingParticles() {
  const [particles, setParticles] = useState<Particle[]>([])
  useEffect(() => {
    setParticles(
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: 2 + Math.random() * 3,
        duration: 6 + Math.random() * 10,
        delay: Math.random() * 6,
      }))
    )
  }, [])
  if (particles.length === 0) return null
  return (
    <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-foreground/10"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size }}
          animate={{ y: [0, -24, 0], x: [0, 8, -8, 0], opacity: [0.2, 0.7, 0.2] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  )
}

// ─── Scroll-reveal wrapper ───────────────────────────────────────────────

function RevealUp({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: "-72px 0px" })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
      transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94], delay }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// ─── Word-by-word animated title with gradient wind ────────────────────

function WindWord({
  word,
  delay,
  index,
  speedMultiplier = 1,
  opacityScale = 1,
  entryEffect = true,
  textClass = "uppercase tracking-wide",
}: {
  word: string
  delay: number
  index: number
  speedMultiplier?: number
  opacityScale?: number
  entryEffect?: boolean
  textClass?: string
}) {
  const baseDuration = (4.5 + index * 0.3) / speedMultiplier
  const lightOpacity = (0.55 * opacityScale).toFixed(2)
  const darkOpacity = (0.58 * opacityScale).toFixed(2)
  const lightMid = (0.38 * opacityScale).toFixed(2)
  const darkMid = (0.42 * opacityScale).toFixed(2)

  return (
    <motion.span
      initial={entryEffect ? { opacity: 0, y: 32, filter: "blur(8px)" } : false}
      animate={entryEffect ? { opacity: 1, y: 0, filter: "blur(0px)" } : undefined}
      transition={entryEffect ? { duration: 0.65, ease: [0.22, 1, 0.36, 1], delay } : undefined}
      className="inline-block mr-[0.3em] relative"
    >
      {/* base text layer */}
      <span className={`relative z-10 select-none ${textClass}`}>{word}</span>

      {/* light mode wind */}
      <motion.span
        aria-hidden
        className={`absolute inset-0 z-20 pointer-events-none dark:hidden ${textClass}`}
        style={{
          backgroundImage: `linear-gradient(105deg, transparent 25%, rgba(210,210,210,0.0) 35%, rgba(230,230,230,${lightMid}) 47%, rgba(245,245,245,${lightOpacity}) 50%, rgba(230,230,230,${lightMid}) 53%, rgba(210,210,210,0.0) 62%, transparent 72%)`,
          backgroundSize: "300% 100%",
          backgroundClip: "text",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          color: "transparent",
        }}
        animate={{ backgroundPosition: ["250% center", "-120% center"] }}
        transition={{ duration: baseDuration, delay: 1.2 + index * 0.22, repeat: Infinity, repeatDelay: 0, ease: "linear" }}
      >
        {word}
      </motion.span>

      {/* dark mode wind */}
      <motion.span
        aria-hidden
        className={`absolute inset-0 z-20 pointer-events-none hidden dark:inline-block ${textClass}`}
        style={{
          backgroundImage: `linear-gradient(105deg, transparent 25%, rgba(45,45,55,0.0) 35%, rgba(38,38,48,${darkMid}) 47%, rgba(26,26,34,${darkOpacity}) 50%, rgba(38,38,48,${darkMid}) 53%, rgba(45,45,55,0.0) 62%, transparent 72%)`,
          backgroundSize: "300% 100%",
          backgroundClip: "text",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          color: "transparent",
        }}
        animate={{ backgroundPosition: ["250% center", "-120% center"] }}
        transition={{ duration: baseDuration, delay: 1.2 + index * 0.22, repeat: Infinity, repeatDelay: 0, ease: "linear" }}
      >
        {word}
      </motion.span>
    </motion.span>
  )
}

function AnimatedTitle({ text, className }: { text: string; className?: string }) {
  const words = text.split(" ")
  return (
    <span className={`inline-flex flex-nowrap ${className ?? ""}`}>
      {words.map((word, i) => (
        <WindWord key={i} word={word} delay={0.25 + i * 0.07} index={i} />
      ))}
    </span>
  )
}

// Slower, subtler variant for section headings — reserved for future use

// ─── Feature card ────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: Users,
    title: "Live RSVP & CRM",
    description:
      "Track guest responses, +1s, and dynamic child age groups in real-time. Full attendee history at a glance.",
    color: "from-blue-500/10 to-blue-500/5",
    iconBg: "bg-blue-500/10 border-blue-500/20",
    iconColor: "text-blue-500",
  },
  {
    icon: ChefHat,
    title: "Dietary & Export Reports",
    description:
      "Collect dietary needs, allergies, and meal choices before the deadline. Export a ready-to-send PDF for your caterer — zero back-and-forth.",
    color: "from-orange-500/10 to-orange-500/5",
    iconBg: "bg-orange-500/10 border-orange-500/20",
    iconColor: "text-orange-500",
  },
  {
    icon: MapPin,
    title: "Smart Logistics & Routing",
    description:
      "Automate hotel room blocks and shuttle bus routing based on guest locations. No more manual coordination.",
    color: "from-emerald-500/10 to-emerald-500/5",
    iconBg: "bg-emerald-500/10 border-emerald-500/20",
    iconColor: "text-emerald-500",
  },
  {
    icon: LayoutGrid,
    title: "Drag & Drop Seating",
    description:
      "Visual seating planner with intelligent conflict warnings, VIP tagging, and instant export to PDF.",
    color: "from-violet-500/10 to-violet-500/5",
    iconBg: "bg-violet-500/10 border-violet-500/20",
    iconColor: "text-violet-500",
  },
]

function FeatureCard({
  feature,
  index,
}: {
  feature: (typeof FEATURES)[0]
  index: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: "-60px 0px" })
  const Icon = feature.icon
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 36, scale: 0.96 }}
      animate={inView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 36, scale: 0.96 }}
      transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: index * 0.1 }}
    >
      <Card className="group h-full relative overflow-hidden border-border hover:border-border/80 hover:shadow-lg transition-all duration-300">
        <div
          className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none`}
        />
        <CardHeader className="pb-3">
          <div
            className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${feature.iconBg} group-hover:scale-110 transition-transform duration-300 mb-1`}
          >
            <Icon className={`h-5 w-5 ${feature.iconColor}`} />
          </div>
          <h3 className="font-semibold text-base leading-snug">{feature.title}</h3>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
        </CardContent>
      </Card>
    </motion.div>
  )
}

// ─── Pricing data ────────────────────────────────────────────────────────

const PLANS = [
  {
    name: "Starter",
    price: "$49",
    period: "/mo",
    description: "Perfect for independent planners starting out.",
    features: [
      "Up to 3 active events",
      "Standard RSVP & guest CRM",
      "Drag & drop seating chart",
      "Guest table assignments",
      "Email support",
    ],
    cta: "Get Started",
    popular: false,
    variant: "outline" as const,
  },
  {
    name: "Professional",
    price: "$99",
    period: "/mo",
    description: "For growing agencies managing multiple events.",
    features: [
      "Up to 10 active events",
      "Everything in Starter",
      "PDF/CSV export for all suppliers",
      "Automated shuttle routing",
      "Priority support",
    ],
    cta: "Get Started",
    popular: false,
    variant: "outline" as const,
  },
  {
    name: "Agency",
    price: "$249",
    period: "/mo",
    description: "Unlimited power for large-scale event agencies.",
    features: [
      "Unlimited active events",
      "Everything in Professional",
      "White-label client portals",
      "Custom domains",
      "Dedicated account manager",
    ],
    cta: "Contact Sales",
    popular: true,
    variant: "default" as const,
  },
]

function PricingCard({ plan, index }: { plan: (typeof PLANS)[0]; index: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: "-60px 0px" })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
      transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: index * 0.12 }}
      className="relative"
    >
      {plan.popular && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-10">
          <Badge className="bg-primary text-primary-foreground px-3 py-0.5 text-xs font-semibold shadow-md">
            Most Popular
          </Badge>
        </div>
      )}
      <Card
        className={`h-full flex flex-col transition-all duration-300 ${
          plan.popular
            ? "border-primary shadow-lg shadow-primary/10 ring-1 ring-primary/20"
            : "border-border hover:border-border/70 hover:shadow-md"
        }`}
      >
        <CardHeader className="pb-4">
          <p className="text-sm font-medium text-muted-foreground">{plan.name}</p>
          <div className="flex items-end gap-0.5 mt-1">
            <span className="text-4xl font-extrabold tracking-tight">{plan.price}</span>
            <span className="text-muted-foreground text-sm mb-1.5">{plan.period}</span>
          </div>
          <p className="text-sm text-muted-foreground">{plan.description}</p>
        </CardHeader>
        <CardContent className="flex flex-col flex-1 gap-5">
          <ul className="space-y-2.5 flex-1">
            {plan.features.map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm">
                <CheckCircle className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                <span className="text-foreground/80">{f}</span>
              </li>
            ))}
          </ul>
            <Button
              variant={plan.popular ? "default" : "outline"}
              className="w-full gap-2"
              asChild
            >
              <Link href="/register">
                {plan.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
        </CardContent>
      </Card>
    </motion.div>
  )
}

// ─── Marquee Banner ──────────────────────────────────────────────────────

const MARQUEE_ITEMS = [
  { icon: Users,           label: "Live RSVP Tracking"         },
  { icon: LayoutGrid,      label: "Drag & Drop Seating"        },
  { icon: Bus,             label: "Smart Shuttle Routing"      },
  { icon: BedDouble,       label: "Hotel Block Management"     },
  { icon: Music2,          label: "DJ Briefing System"         },
  { icon: ChefHat,         label: "Dietary Export Reports"     },
  { icon: BarChart2,       label: "Real-Time Analytics"        },
  { icon: UserCheck,       label: "Guest CRM"                  },
  { icon: Share2,          label: "Branded Guest Portal"       },
  { icon: Building2,       label: "White-Label Ready"          },
  { icon: CheckCircle,     label: "Zero Spreadsheets"          },
  { icon: FileSpreadsheet, label: "Instant Supplier Exports"   },
]

// duplicate for seamless infinite loop
const MARQUEE_DOUBLED = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS]

function MarqueeBanner() {
  return (
    <div className="relative w-full overflow-hidden border-y border-border/50 bg-gradient-to-r from-muted/60 via-background to-muted/60 py-0">

      {/* ── Scrolling ticker ── */}
      <div className="relative py-3.5 overflow-hidden">
        {/* left/right fade masks */}
        <div className="pointer-events-none absolute left-0 top-0 h-full w-24 bg-gradient-to-r from-background to-transparent z-10" />
        <div className="pointer-events-none absolute right-0 top-0 h-full w-24 bg-gradient-to-l from-background to-transparent z-10" />

        <motion.div
          className="flex gap-0 whitespace-nowrap will-change-transform"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 32, repeat: Infinity, ease: "linear" }}
        >
          {MARQUEE_DOUBLED.map((item, i) => {
            const Icon = item.icon
            return (
              <span
                key={i}
                className="inline-flex items-center gap-2 px-7 text-sm font-medium text-muted-foreground shrink-0 select-none"
              >
                <Icon className="h-3.5 w-3.5 text-foreground/40 shrink-0" strokeWidth={1.8} />
                {item.label}
                <span className="ml-5 h-1 w-1 rounded-full bg-border inline-block" />
              </span>
            )
          })}
        </motion.div>
      </div>
    </div>
  )
}

// ─── Pain Points Section ─────────────────────────────────────────────────

const PAIN_POINTS = [
  {
    icon: TableProperties,
    accent: "text-orange-500",
    accentBg: "bg-orange-500/8 border-orange-500/20",
    title: "The Spreadsheet Nightmare",
    description:
      "Tracking RSVPs across 5 different platforms and manual Excel updates that break the moment someone edits the wrong cell.",
  },
  {
    icon: MessageSquareX,
    accent: "text-red-500",
    accentBg: "bg-red-500/8 border-red-500/20",
    title: "The WhatsApp Blackhole",
    description:
      "Answering 'what time is the shuttle?' for the 100th time while critical messages drown in group noise.",
  },
  {
    icon: AlertTriangle,
    accent: "text-amber-500",
    accentBg: "bg-amber-500/8 border-amber-500/20",
    title: "Last-Minute Dietary Panic",
    description:
      "A guest turns vegan 2 hours before dinner, and the chef has no idea. The kitchen is already plating.",
  },
]

function PainPointsSection() {
  return (
    <section className="relative py-24 bg-muted/30 border-y border-border/60">
      {/* subtle top/bottom fade blends into adjacent sections */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-background to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-background to-transparent" />

      <div className="container mx-auto px-4 sm:px-6 relative z-10">
          <RevealUp className="text-center mb-14 max-w-4xl mx-auto">
              <div className="inline-flex items-center justify-center rounded-full border border-border bg-muted/60 px-5 py-1.5 mb-6">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Ditch the spreadsheets</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight mt-4">
                Sound Familiar?
              </h2>
            <p className="mt-4 text-muted-foreground text-balance">
              Endless WhatsApp threads, last-minute allergy panics, and scattered vendor updates.
              We know you&apos;re tired. It&apos;s time to upgrade.
            </p>
          </RevealUp>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PAIN_POINTS.map((point, i) => {
            const Icon = point.icon
            return (
              <RevealUp key={point.title} delay={i * 0.12}>
                <motion.div
                  whileHover={{ y: -4, transition: { duration: 0.25, ease: "easeOut" } }}
                  className="group relative h-full rounded-2xl border border-border bg-card p-6 flex flex-col gap-4 overflow-hidden"
                >
                  {/* very subtle color wash on hover */}
                  <div className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-400 bg-gradient-to-br from-foreground/[0.02] to-transparent rounded-2xl" />

                  <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${point.accentBg}`}>
                    <Icon className={`h-5 w-5 ${point.accent}`} strokeWidth={1.8} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-base mb-2">{point.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{point.description}</p>
                  </div>
                </motion.div>
              </RevealUp>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ─── Old Way vs New Way ──────────────────────────────────────────────────

const COMPARISONS = [
  {
    oldIcon: FileSpreadsheet,
    oldText: "5 different Excel sheets",
    newText: "One centralized live dashboard",
  },
  {
    oldIcon: MessageCircleOff,
    oldText: "Chasing guests on WhatsApp",
    newText: "Automated smart RSVP collection",
  },
  {
    oldIcon: StickyNote,
    oldText: "Sticky notes for dietary needs",
    newText: "One-click dietary & supplier export (PDF/CSV)",
  },
  {
    oldIcon: MousePointerClick,
    oldText: "Manual table assignments",
    newText: "Drag & drop seating with conflict alerts",
  },
]

function OldVsNewSection() {
  return (
    <section className="relative py-28 overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-background to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-background to-transparent" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[800px] rounded-full bg-primary/4 blur-[120px]" />

      <div className="container mx-auto px-4 sm:px-6 relative z-10">
        <RevealUp className="text-center mb-16 max-w-2xl mx-auto">
            <div className="inline-flex items-center justify-center rounded-full border border-border bg-muted/60 px-5 py-1.5 mb-6">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                <WindWord word="The Shift" delay={0} index={0} speedMultiplier={0.5} opacityScale={0.6} entryEffect={false} textClass="tracking-[0.18em]" />
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight mt-4">
              Old Way vs. New Way
            </h2>
            <p className="mt-3 text-muted-foreground max-w-lg mx-auto text-balance">
              Stop managing chaos. Start managing events
            </p>
        </RevealUp>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {/* Old Way */}
          <RevealUp delay={0.1}>
            <div className="rounded-2xl border border-red-200/40 dark:border-red-900/30 bg-red-50/30 dark:bg-red-950/10 p-6 sm:p-8 h-full">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-9 w-9 rounded-lg bg-red-100 dark:bg-red-950/40 border border-red-200/60 dark:border-red-800/40 flex items-center justify-center">
                  <X className="h-4 w-4 text-red-500" strokeWidth={2.5} />
                </div>
                <span className="text-sm font-semibold text-red-600/80 dark:text-red-400/80 uppercase tracking-widest">The Old Way</span>
              </div>
              <ul className="space-y-4">
                {COMPARISONS.map((c, i) => {
                  const Icon = c.oldIcon
                  return (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: -16 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, margin: "-40px" }}
                      transition={{ duration: 0.5, delay: i * 0.08, ease: "easeOut" }}
                      className="flex items-center gap-3"
                    >
                      <div className="h-8 w-8 rounded-lg bg-red-100/60 dark:bg-red-950/30 border border-red-200/40 dark:border-red-900/30 flex items-center justify-center shrink-0">
                        <Icon className="h-3.5 w-3.5 text-red-400" strokeWidth={1.8} />
                      </div>
                      <span className="text-sm text-muted-foreground line-through decoration-red-300/60">{c.oldText}</span>
                    </motion.li>
                  )
                })}
              </ul>
            </div>
          </RevealUp>

          {/* New Way */}
          <RevealUp delay={0.2}>
            <div className="rounded-2xl border border-emerald-200/50 dark:border-emerald-900/40 bg-emerald-50/30 dark:bg-emerald-950/10 p-6 sm:p-8 h-full relative overflow-hidden">
              {/* subtle glow */}
              <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-400/5 to-transparent" />
              <div className="flex items-center gap-3 mb-6">
                <div className="h-9 w-9 rounded-lg bg-emerald-100 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40 flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-emerald-500" strokeWidth={2.5} />
                </div>
                <span className="text-sm font-semibold text-emerald-600/80 dark:text-emerald-400/80 uppercase tracking-widest">The New Way</span>
              </div>
              <ul className="space-y-4">
                {COMPARISONS.map((c, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: 16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.5, delay: 0.15 + i * 0.08, ease: "easeOut" }}
                    className="flex items-center gap-3"
                  >
                    <div className="h-8 w-8 rounded-lg bg-emerald-100/60 dark:bg-emerald-950/30 border border-emerald-200/40 dark:border-emerald-900/30 flex items-center justify-center shrink-0">
                      <CheckCircle className="h-3.5 w-3.5 text-emerald-500" strokeWidth={2} />
                    </div>
                    <span className="text-sm font-medium text-foreground/80">{c.newText}</span>
                  </motion.li>
                ))}
              </ul>
            </div>
          </RevealUp>
        </div>
      </div>
    </section>
  )
}

// ─── How It Works ────────────────────────────────────────────────────────

const STEPS = [
  {
    number: "01",
    icon: Settings,
    title: "Set the Stage",
    description: "Enter event details, menu options, and VIP rules in under 5 minutes.",
  },
  {
    number: "02",
    icon: Share2,
    title: "Share the Magic",
    description: "Give your clients their branded QR code and link to share with guests.",
  },
  {
    number: "03",
    icon: BarChart3,
    title: "Watch it Populate",
    description: "Sit back as guest lists, shuttle routes, and dietary reports generate automatically.",
  },
]

function HowItWorksSection() {
  return (
    <section className="relative py-28 bg-muted/20 border-y border-border/50 overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-background to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-background to-transparent" />

      <div className="container mx-auto px-4 sm:px-6 relative z-10">
        <RevealUp className="text-center mb-16 max-w-2xl mx-auto">
          <div className="inline-flex items-center justify-center rounded-full border border-border bg-muted/60 px-5 py-1.5 mb-6">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">How It Works</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
            From setup to execution in 3 steps
          </h2>
        </RevealUp>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto relative">
          {/* connector lines on desktop */}
          <div className="hidden md:block pointer-events-none absolute top-[2.6rem] left-[calc(33.3%+0.5rem)] right-[calc(33.3%+0.5rem)] h-px bg-border/60" />

          {STEPS.map((step, i) => {
            const Icon = step.icon
            return (
              <RevealUp key={step.number} delay={i * 0.14}>
                <motion.div
                  whileHover={{ y: -4, transition: { duration: 0.25, ease: "easeOut" } }}
                  className="group relative flex flex-col items-center text-center p-6 sm:p-8 rounded-2xl border border-border bg-card hover:border-border/70 hover:shadow-lg transition-all duration-300"
                >
                  <div className="relative mb-5">
                    <div className="h-14 w-14 rounded-2xl border border-border bg-muted/60 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                      <Icon className="h-6 w-6 text-foreground/70" strokeWidth={1.6} />
                    </div>
                    <span className="absolute -top-2 -right-2 text-[10px] font-black tracking-widest text-muted-foreground/50 leading-none">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="font-semibold text-base mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                </motion.div>
              </RevealUp>
            )
          })}
        </div>
      </div>
    </section>
  )
}



// ─── Social Proof Avatars ────────────────────────────────────────────────

const AVATAR_INITIALS = ["SR", "MK", "AL", "JD", "PN"]
const AVATAR_COLORS = [
  "bg-violet-500",
  "bg-sky-500",
  "bg-emerald-500",
  "bg-rose-500",
  "bg-amber-500",
]

function SocialProof() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 1.35 }}
          className="mt-20 flex flex-col sm:flex-row items-center justify-center gap-3"
    >
      {/* Overlapping avatars */}
      <div className="flex items-center -space-x-2">
        {AVATAR_INITIALS.map((initials, i) => (
          <div
            key={i}
            className={`h-7 w-7 rounded-full ${AVATAR_COLORS[i]} border-2 border-background flex items-center justify-center`}
            style={{ zIndex: AVATAR_INITIALS.length - i }}
          >
            <span className="text-[9px] font-bold text-white leading-none">{initials}</span>
          </div>
        ))}
          {/* +200 overflow badge */}
        <div
          className="h-7 w-7 rounded-full bg-muted border-2 border-background flex items-center justify-center"
          style={{ zIndex: 0 }}
        >
          <span className="text-[8px] font-bold text-muted-foreground leading-none">200+</span>
        </div>
      </div>
      {/* Text */}
      <div className="flex items-center gap-1.5">
        <div className="flex gap-px">
          {[...Array(5)].map((_, i) => (
            <svg key={i} className="h-3 w-3 fill-amber-400 text-amber-400" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          ))}
        </div>
        <span className="text-xs text-muted-foreground">
          Trusted by <span className="font-semibold text-foreground/80">200+ elite</span> event planners
        </span>
      </div>
    </motion.div>
  )
}




// ─── Liquid Mercury Button ───────────────────────────────────────────────

function LiquidMercuryButton() {
    const router = useRouter()
    const ref = useRef<HTMLButtonElement>(null)
    const mouseX = useMotionValue(0.5)
    const mouseY = useMotionValue(0.5)
    const nebulaOpacity = useMotionValue(0)
    const { resolvedTheme } = useTheme()
    // Tema bilgisini ref'te tut — transform fonksiyonu closure'da stale kalmaz
    const isDarkRef = useRef(false)
    useEffect(() => {
      isDarkRef.current = resolvedTheme === "dark"
    }, [resolvedTheme])

    const handleMouseMove = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      mouseX.set((e.clientX - rect.left) / rect.width)
      mouseY.set((e.clientY - rect.top) / rect.height)
    }, [mouseX, mouseY])

    const handleMouseEnter = useCallback(() => {
      nebulaOpacity.set(1)
    }, [nebulaOpacity])

    const handleMouseLeave = useCallback(() => {
      nebulaOpacity.set(0)
      mouseX.set(0.5)
      mouseY.set(0.5)
    }, [mouseX, mouseY, nebulaOpacity])

    // SSR'da her zaman light nebula (beyaz) → hydration mismatch yok
    // Tema değişince isDarkRef güncellenir, sonraki mousemove doğru rengi üretir
    const nebulaBg = useTransform(
      [mouseX, mouseY],
      ([x, y]: number[]) => {
        const px = `${(x as number) * 100}%`
        const py = `${(y as number) * 100}%`
        if (isDarkRef.current) {
          return `radial-gradient(circle 80px at ${px} ${py}, rgba(50,55,65,0.45) 0%, rgba(60,65,75,0.18) 50%, transparent 70%)`
        }
        return `radial-gradient(circle 80px at ${px} ${py}, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 50%, transparent 70%)`
      }
    )

  return (
    <motion.button
      ref={ref}
        onClick={() => router.push("/interactive-demo")}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 1.0 }}
      whileTap={{ scale: 0.97 }}
          className="relative inline-flex items-center justify-center gap-2 px-7 h-11 rounded-full cursor-pointer select-none overflow-hidden"
            style={{
              background: "var(--primary)",
              boxShadow: "0 1px 4px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.08)",
              border: "1.5px solid color-mix(in oklch, var(--primary) 60%, var(--primary-foreground) 40%)",
            }}
      >
        {/* Nebula spotlight */}
        <motion.div
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{ background: nebulaBg, opacity: nebulaOpacity }}
          transition={{ opacity: { duration: 0.15 } }}
        />

        {/* Text */}
        <span
          className="relative z-10 text-sm font-semibold tracking-wide"
          style={{ color: "var(--primary-foreground)" }}
          >
            View Live Demo
          </span>

         {/* Arrow */}
          <ArrowRight
            className="relative z-10 h-4 w-4 shrink-0"
            style={{ color: "var(--primary-foreground)" }}
        />
    </motion.button>
  )
}

// ─── Main Component ──────────────────────────────────────────────────────

export function HomePageClient() {
  const { scrollY } = useScroll()
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === "dark"

  const navBgOpacity = useTransform(scrollY, [0, 60], [0, 1])
  const navBgColor = useMotionValue("255,255,255")
  const navHeaderBg = useMotionTemplate`rgba(${navBgColor}, 0)`
  const navFillBg = useMotionTemplate`rgba(${navBgColor}, 0.6)`

  useEffect(() => {
    navBgColor.set(isDark ? "15,15,20" : "255,255,255")
  }, [isDark, navBgColor])

  // Hero parallax — window scroll based, no ref needed
  const heroY = useTransform(scrollY, [0, 600], ["0%", "30%"])
  const heroOpacity = useTransform(scrollY, [0, 800], [1, 0])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })
  }, [])

  return (
    <div className="min-h-screen bg-background relative">
      <FloatingParticles />

      {/* ── Navbar ──────────────────────────────────────────────────── */}
      <motion.header
        variants={navVariants}
        initial="hidden"
        animate="visible"
          style={{ backgroundColor: navHeaderBg }}
          className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md border-b border-border/60"
        >
          {/* Animated background fill — opacity driven by scroll, color driven by theme */}
          <motion.div
            className="pointer-events-none absolute inset-0 -z-10"
            style={{ backgroundColor: navFillBg, opacity: navBgOpacity }}
        />
        <div className="container mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          {/* Logo */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex items-center gap-2.5"
          >
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <Building2 className="h-[18px] w-[18px] text-primary-foreground" />
            </div>
              <span className="font-bold text-base tracking-tight">FeteOS</span>
          </motion.div>

          {/* Nav actions */}
            <motion.div
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="flex items-center gap-2"
            >
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/login">Login</Link>
                  </Button>
                  <Button size="sm" asChild>
                    <Link href="/register">Get Started</Link>
                  </Button>
                <ThemeToggle inline />
            </motion.div>
        </div>
      </motion.header>

      <main className="relative z-10">

        {/* ── Hero ──────────────────────────────────────────────────── */}
          <section className="relative flex flex-col items-center justify-center text-center min-h-[700px] lg:min-h-[860px] pt-36 pb-16 overflow-hidden">
              {/* ── Dot-grid texture ── */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, hsl(var(--foreground)/0.07) 1px, transparent 1px)",
                  backgroundSize: "28px 28px",
                }}
              />
              {/* ── Multi-layer radial glow ── */}
              <div className="pointer-events-none absolute top-[-10%] left-1/2 -translate-x-1/2 h-[700px] w-[900px] rounded-full bg-primary/8 blur-[120px]" />
              <div className="pointer-events-none absolute top-[20%] left-[15%] h-[340px] w-[340px] rounded-full bg-violet-500/6 blur-[90px]" />
              <div className="pointer-events-none absolute top-[15%] right-[12%] h-[280px] w-[280px] rounded-full bg-sky-500/6 blur-[80px]" />
              <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 h-[300px] w-[700px] rounded-full bg-primary/5 blur-[80px]" />
              {/* ── Vignette edge fade ── */}
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,transparent_40%,hsl(var(--background)/0.8)_100%)]" />
              {/* ── Decorative arc rings ── */}
              <div className="pointer-events-none absolute -top-20 -right-20 h-[420px] w-[420px] rounded-full border border-foreground/[0.04]" />
              <div className="pointer-events-none absolute top-1/2 -translate-y-1/2 -left-32 h-[360px] w-[360px] rounded-full border border-foreground/[0.04]" />
              <div className="pointer-events-none absolute -bottom-20 left-1/2 -translate-x-1/2 h-[560px] w-[560px] rounded-full border border-foreground/[0.04]" />

                  <motion.div
                    style={{ y: heroY, opacity: heroOpacity }}
                    className="container mx-auto px-4 sm:px-6 relative z-10 w-full"
                  >

                    <h1 className="flex flex-col items-center gap-1 max-w-3xl mx-auto leading-none">
                      {/* Line 1 — ORCHESTRATE */}
                      <span className="font-sans font-bold uppercase tracking-[0.3em] text-2xl sm:text-3xl text-foreground/80">
                        <AnimatedTitle text="ORCHESTRATE" />
                      </span>
                      {/* Line 2 — FLAWLESS WEDDINGS */}
                        <span className="font-[family-name:var(--font-playfair)] italic text-5xl sm:text-6xl lg:text-7xl text-foreground/90 leading-tight inline-flex flex-nowrap">
                          <AnimatedTitle text="Flawless Weddings" />
                        </span>
                    </h1>

                  <motion.p
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.8 }}
                    className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-[520px] mx-auto leading-relaxed"
                  >
                    One command center for RSVPs, seating, logistics &amp; suppliers.
                    <br />
                    <span className="text-foreground/70 font-medium">From invite to last dance — nothing slips through.</span>
                  </motion.p>

                        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
                          <LiquidMercuryButton />
                        </div>

                    {/* Social proof row */}
                    <SocialProof />


                  </motion.div>
            </section>

          {/* ── Marquee Banner ────────────────────────────────────────── */}
          <div className="relative z-10">
            <MarqueeBanner />

          {/* ── Device Showreel ───────────────────────────────────────── */}
          </div>
            <ParallaxBentoShowcase />
          <div className="relative z-10">

            {/* ── Pain Points ───────────────────────────────────────────── */}
            <PainPointsSection />

            {/* ── Old Way vs New Way ────────────────────────────────────── */}
            <OldVsNewSection />

            {/* ── Features ──────────────────────────────────────────────── */}
            <section className="container mx-auto px-4 sm:px-6 py-20">
                <RevealUp className="text-center mb-12">
                  <div className="inline-flex items-center justify-center rounded-full border border-border bg-muted/60 px-5 py-1.5 mb-6">
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Platform Features</span>
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                    Everything You Need
                  </h2>
                  <p className="mt-3 text-muted-foreground max-w-lg mx-auto text-balance">
                    Built for professional planners who manage complexity at scale
                  </p>
                </RevealUp>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {FEATURES.map((f, i) => (
                  <FeatureCard key={f.title} feature={f} index={i} />
                ))}
              </div>
            </section>

            {/* ── How It Works ──────────────────────────────────────────── */}
            <HowItWorksSection />

            {/* ── Pricing ───────────────────────────────────────────────── */}
            <section className="container mx-auto px-4 sm:px-6 py-24">
            <RevealUp className="text-center mb-14">
              <div className="inline-flex items-center justify-center rounded-full border border-border bg-muted/60 px-5 py-1.5 mb-6">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  <WindWord word="Pricing" delay={0} index={0} speedMultiplier={0.5} opacityScale={0.6} entryEffect={false} textClass="tracking-[0.18em]" />
                </span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                Simple, Transparent Pricing
              </h2>
                <p className="mt-3 text-muted-foreground max-w-md mx-auto text-balance">
                  No free tiers, no surprises — just professional tools at a professional price.
                </p>
            </RevealUp>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7 max-w-5xl mx-auto">
            {PLANS.map((plan, i) => (
              <PricingCard key={plan.name} plan={plan} index={i} />
            ))}
          </div>
          </section>

          </div>{/* end -mt-[100vh] wrapper */}

        </main>

      {/* ── Footer ────────────────────────────────────────────────────── */}
      <footer className="border-t border-border bg-muted/20">
        <div className="container mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
            {/* Brand */}
            <div className="col-span-2 sm:col-span-1 space-y-3">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center">
                  <Building2 className="h-4 w-4 text-primary-foreground" />
                </div>
                <span className="font-bold text-sm">FeteOS</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-[180px]">
                The professional operating system for event planners and agencies.
              </p>
            </div>

              {/* Product */}
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-foreground/60">Product</p>
                <ul className="space-y-2">
                  {["Features", "Pricing", "Changelog", "Roadmap"].map((item) => (
                    <li key={item}>
                      <Link href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                        {item}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Company */}
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-foreground/60">Company</p>
                <ul className="space-y-2">
                  {[
                    { label: "About", href: "/about" },
                    { label: "Blog", href: "#" },
                    { label: "Careers", href: "#" },
                    { label: "Contact", href: "#" },
                  ].map((item) => (
                    <li key={item.label}>
                      <Link href={item.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Legal */}
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-foreground/60">Legal</p>
                <ul className="space-y-2">
                  {[
                    { label: "Privacy Policy", href: "/privacy-policy" },
                    { label: "Terms of Service", href: "/terms" },
                    { label: "Cookie Policy", href: "/cookie-policy" },
                    { label: "GDPR", href: "/privacy-policy#gdpr" },
                  ].map((item) => (
                    <li key={item.label}>
                      <Link href={item.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
          </div>

          <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()} FeteOS. All rights reserved.
            </p>
          </div>
          </div>
        </footer>

    </div>
  )
}

"use client"

import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  LayoutDashboard,
  Users,
  TableProperties,
  Bus,
  Music2,
  TrendingUp,
  User,
  Building2,
  ChefHat,
  UserPlus,
  Download,
  BarChart,
  Search,
} from "lucide-react"
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@/components/ui/command"

// ─── Types ────────────────────────────────────────────────────────────────────

export type TabKey = "overview" | "songs" | "seating" | "guests" | "hotels" | "shuttles" | "analytics"

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onNavigate: (tab: TabKey) => void
  onAction?: (action: string) => void
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const NAV_COMMANDS = [
  { label: "Overview",                    tab: "overview"  as TabKey, icon: LayoutDashboard, description: "Dashboard summary & critical actions" },
  { label: "Guests",                      tab: "guests"    as TabKey, icon: Users,            description: "Full guest list & RSVP management"    },
  { label: "Seating",                     tab: "seating"   as TabKey, icon: TableProperties,  description: "Table layout & seat assignments"       },
  { label: "Logistics (Shuttles/Hotels)", tab: "shuttles"  as TabKey, icon: Bus,              description: "Shuttle routes & hotel blocks"         },
  { label: "Music & DJ",                  tab: "songs"     as TabKey, icon: Music2,            description: "Song requests & DJ briefing"           },
  { label: "Analytics",                   tab: "analytics" as TabKey, icon: TrendingUp,        description: "RSVP velocity & meal distribution"     },
]

const GUEST_COMMANDS = [
  { label: "Chapman Family Group (VIP)",  tab: "guests" as TabKey, badge: "VIP",       badgeColor: "bg-indigo-500/15 border-indigo-500/30 text-indigo-600 dark:text-indigo-400"   },
  { label: "James Holt (Unseated)",       tab: "guests" as TabKey, badge: "Unseated",  badgeColor: "bg-amber-500/15 border-amber-500/30 text-amber-600 dark:text-amber-400"      },
  { label: "Elena Rossi",                 tab: "guests" as TabKey, badge: "Attending", badgeColor: "bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400" },
]

const STATUS_COMMANDS = [
  { label: "Route B (22/20 — Over Capacity)", tab: "shuttles" as TabKey, icon: Bus,       urgency: "critical", badge: "⚠ Critical" },
  { label: "Ritz-Carlton (90% Full)",          tab: "hotels"   as TabKey, icon: Building2, urgency: "high",     badge: "⚡ High"    },
  { label: "Meal Selections (143/143 Locked)", tab: "overview" as TabKey, icon: ChefHat,   urgency: "ok",       badge: "✓ Ready"   },
]

const ACTION_COMMANDS = [
  { label: "+ Add New Guest",            action: "add-guest",  icon: UserPlus, description: "Open the add guest form"           },
  { label: "Export DJ Brief",            action: "export-dj",  icon: Download, description: "Download the full DJ brief text"   },
  { label: "Generate Analytics Report", action: "analytics",  icon: BarChart, description: "Jump to analytics & export report" },
]

// ─── Component ────────────────────────────────────────────────────────────────

export function GlobalCommandPalette({ open, onOpenChange, onNavigate, onAction }: CommandPaletteProps) {
  const [query, setQuery] = React.useState("")

  // Reset query on close
  React.useEffect(() => {
    if (!open) setQuery("")
  }, [open])

  // Close on Escape
  React.useEffect(() => {
    if (!open) return
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onOpenChange(false)
    }
    document.addEventListener("keydown", handleKey)
    return () => document.removeEventListener("keydown", handleKey)
  }, [open, onOpenChange])

  function handleNavigate(tab: TabKey) {
    onNavigate(tab)
    onOpenChange(false)
  }

  function handleAction(action: string, tab?: TabKey) {
    if (tab) onNavigate(tab)
    onAction?.(action)
    onOpenChange(false)
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="cp-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[200] backdrop-blur-md bg-black/40"
            onClick={() => onOpenChange(false)}
          />

          {/* Panel */}
          <div className="fixed inset-0 z-[201] flex items-start justify-center pt-[12vh] px-4 pointer-events-none">
            <motion.div
              key="cp-panel"
              initial={{ opacity: 0, scale: 0.94, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -12 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[580px] pointer-events-auto"
            >
              <Command
                className="bg-white/90 dark:bg-slate-900/95 border border-white/20 shadow-2xl rounded-2xl overflow-hidden flex flex-col"
                shouldFilter
              >
                <CommandInput
                  placeholder="Search commands, guests, or jump to a section..."
                  value={query}
                  onValueChange={setQuery}
                  className="text-sm"
                />

                <CommandList className="max-h-[420px] overflow-y-auto py-1">
                  <CommandEmpty>
                    <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground/60">
                      <Search className="h-6 w-6 opacity-40" />
                      <span className="text-sm font-medium">No results found.</span>
                    </div>
                  </CommandEmpty>

                  {/* NAVIGATE */}
                  <CommandGroup heading="Navigate">
                    {NAV_COMMANDS.map((cmd) => {
                      const Icon = cmd.icon
                      return (
                        <CommandItem
                          key={cmd.tab}
                          value={`navigate ${cmd.label}`}
                          onSelect={() => handleNavigate(cmd.tab)}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-xl mx-1 cursor-pointer"
                        >
                          <div className="flex items-center justify-center h-7 w-7 rounded-lg bg-muted border border-border/60 shrink-0">
                            <Icon className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.8} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-medium text-foreground">{cmd.label}</span>
                            <p className="text-[10px] text-muted-foreground/60 leading-none mt-0.5">{cmd.description}</p>
                          </div>
                          <span className="text-[9px] text-muted-foreground/40 font-medium shrink-0">Jump to tab</span>
                        </CommandItem>
                      )
                    })}
                  </CommandGroup>

                  <CommandSeparator className="my-1" />

                  {/* GUESTS */}
                  <CommandGroup heading="Guests">
                    {GUEST_COMMANDS.map((cmd) => (
                      <CommandItem
                        key={cmd.label}
                        value={`guest ${cmd.label}`}
                        onSelect={() => handleNavigate(cmd.tab)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl mx-1 cursor-pointer"
                      >
                        <div className="flex items-center justify-center h-7 w-7 rounded-full bg-slate-100 dark:bg-slate-800 border border-border/60 shrink-0">
                          <User className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" strokeWidth={1.8} />
                        </div>
                        <span className="flex-1 text-sm font-medium text-foreground">{cmd.label}</span>
                        <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full border leading-none shrink-0 ${cmd.badgeColor}`}>
                          {cmd.badge}
                        </span>
                      </CommandItem>
                    ))}
                  </CommandGroup>

                  <CommandSeparator className="my-1" />

                  {/* SYSTEM STATUS & CRISIS */}
                  <CommandGroup heading="System Status & Crisis">
                    {STATUS_COMMANDS.map((cmd) => {
                      const Icon = cmd.icon
                      return (
                        <CommandItem
                          key={cmd.label}
                          value={`status ${cmd.label}`}
                          onSelect={() => handleNavigate(cmd.tab)}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-xl mx-1 cursor-pointer"
                        >
                          <div className="flex items-center justify-center h-7 w-7 rounded-lg bg-muted border border-border/60 shrink-0">
                            <Icon className={`h-3.5 w-3.5 ${
                              cmd.urgency === "critical" ? "text-rose-500"
                              : cmd.urgency === "high"   ? "text-amber-500"
                              : "text-emerald-500"
                            }`} strokeWidth={1.8} />
                          </div>
                          <span className="flex-1 text-sm font-medium text-foreground">{cmd.label}</span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border leading-none shrink-0 ${
                            cmd.urgency === "critical" ? "bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-400"
                            : cmd.urgency === "high"   ? "bg-amber-500/15 border-amber-500/30 text-amber-600 dark:text-amber-400"
                            : "bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                          }`}>
                            {cmd.badge}
                          </span>
                        </CommandItem>
                      )
                    })}
                  </CommandGroup>

                  <CommandSeparator className="my-1" />

                  {/* ACTIONS */}
                  <CommandGroup heading="Actions">
                    {ACTION_COMMANDS.map((cmd) => {
                      const Icon = cmd.icon
                      return (
                        <CommandItem
                          key={cmd.action}
                          value={`action ${cmd.label}`}
                          onSelect={() => handleAction(cmd.action, cmd.action === "analytics" ? "analytics" : undefined)}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-xl mx-1 cursor-pointer"
                        >
                          <div className="flex items-center justify-center h-7 w-7 rounded-lg bg-foreground/[0.06] border border-border/60 shrink-0">
                            <Icon className="h-3.5 w-3.5 text-foreground/70" strokeWidth={1.8} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-medium text-foreground">{cmd.label}</span>
                            <p className="text-[10px] text-muted-foreground/60 leading-none mt-0.5">{cmd.description}</p>
                          </div>
                        </CommandItem>
                      )
                    })}
                  </CommandGroup>
                </CommandList>

                {/* Footer */}
                <div className="flex items-center justify-between px-3 py-2 border-t border-border/60 bg-muted/30 shrink-0">
                  <div className="flex items-center gap-3 text-[10px] text-muted-foreground/50">
                    <span className="flex items-center gap-1">
                      <kbd className="px-1.5 py-0.5 rounded border border-border/80 bg-background text-[9px] font-mono font-semibold">↑↓</kbd>
                      navigate
                    </span>
                    <span className="flex items-center gap-1">
                      <kbd className="px-1.5 py-0.5 rounded border border-border/80 bg-background text-[9px] font-mono font-semibold">↵</kbd>
                      select
                    </span>
                    <span className="flex items-center gap-1">
                      <kbd className="px-1.5 py-0.5 rounded border border-border/80 bg-background text-[9px] font-mono font-semibold">Esc</kbd>
                      close
                    </span>
                  </div>
                  <span className="text-[9px] text-muted-foreground/40 font-medium">Command Palette</span>
                </div>
              </Command>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

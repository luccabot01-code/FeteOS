"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Plus, Trash2, BedDouble, Bus } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// ─── Types ────────────────────────────────────────────────────────────────────

type HotelEntry = { id: string; name: string; totalRooms: string }
type ShuttleEntry = { id: string; routeName: string }

function uid() {
  return Math.random().toString(36).slice(2, 10)
}

// ─── ManageHotelsModal ────────────────────────────────────────────────────────

interface ManageHotelsModalProps {
  open: boolean
  onClose: () => void
}

export function ManageHotelsModal({ open, onClose }: ManageHotelsModalProps) {
  // ── Hotels state ────────────────────────────────────────────────────────────
  const [hotels, setHotels] = useState<HotelEntry[]>([
    { id: uid(), name: "The Ritz-Carlton", totalRooms: "50" },
    { id: uid(), name: "Marriott Downtown", totalRooms: "20" },
  ])

  // ── Shuttle state ────────────────────────────────────────────────────────────
  const [shuttles, setShuttles] = useState<ShuttleEntry[]>([
    { id: uid(), routeName: "Route A — Ritz-Carlton → Venue" },
    { id: uid(), routeName: "Route B — Marriott → Venue" },
  ])

  // ── Hotel helpers ─────────────────────────────────────────────────────────────
  function addHotel() {
    setHotels((prev) => [...prev, { id: uid(), name: "", totalRooms: "" }])
  }
  function updateHotel(id: string, field: keyof Omit<HotelEntry, "id">, value: string) {
    setHotels((prev) => prev.map((h) => (h.id === id ? { ...h, [field]: value } : h)))
  }
  function removeHotel(id: string) {
    setHotels((prev) => prev.filter((h) => h.id !== id))
  }

  // ── Shuttle helpers ───────────────────────────────────────────────────────────
  function addShuttle() {
    setShuttles((prev) => [...prev, { id: uid(), routeName: "" }])
  }
  function updateShuttle(id: string, value: string) {
    setShuttles((prev) => prev.map((s) => (s.id === id ? { ...s, routeName: value } : s)))
  }
  function removeShuttle(id: string) {
    setShuttles((prev) => prev.filter((s) => s.id !== id))
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent
        className="
          max-w-xl w-full p-0 overflow-hidden
          bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl
          border border-white/20 dark:border-slate-700/60
          shadow-[0_24px_80px_rgba(0,0,0,0.22),0_4px_24px_rgba(0,0,0,0.12)]
          rounded-2xl
        "
        onInteractOutside={(e) => e.preventDefault()}
      >
        {/* ── Header ── */}
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/60 shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-base font-bold tracking-tight text-foreground">
              Manage Hotels &amp; Logistics
            </DialogTitle>
            <button
              onClick={onClose}
              className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X size={15} />
            </button>
          </div>
        </DialogHeader>

        {/* ── Body ── */}
        <div className="overflow-y-auto max-h-[70vh] px-6 py-5 flex flex-col gap-7">

          {/* ── Hotels Section ──────────────────────────────────────────────── */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-md bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <BedDouble size={13} className="text-indigo-500" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/70">
                Hotels
              </span>
            </div>

            {/* Column headers */}
            <div className="grid grid-cols-[1fr_100px_28px] gap-2 px-1">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50">Hotel Name</Label>
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50">Total Rooms</Label>
              <span />
            </div>

            <AnimatePresence initial={false}>
              {hotels.map((hotel) => (
                <motion.div
                  key={hotel.id}
                  initial={{ opacity: 0, y: -8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.96, transition: { duration: 0.15 } }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-[1fr_100px_28px] gap-2 items-center"
                >
                  <Input
                    value={hotel.name}
                    onChange={(e) => updateHotel(hotel.id, "name", e.target.value)}
                    placeholder="e.g. The Ritz-Carlton"
                    className="h-8 text-sm bg-background border-border"
                  />
                  <Input
                    value={hotel.totalRooms}
                    onChange={(e) => updateHotel(hotel.id, "totalRooms", e.target.value.replace(/\D/g, ""))}
                    placeholder="50"
                    className="h-8 text-sm bg-background border-border text-center tabular-nums"
                    maxLength={4}
                  />
                  <button
                    onClick={() => removeHotel(hotel.id)}
                    className="h-7 w-7 flex items-center justify-center rounded-lg text-muted-foreground/40 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>

            <button
              onClick={addHotel}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80 transition-colors w-fit pt-0.5"
            >
              <Plus size={13} />
              Add Hotel
            </button>
          </section>

          {/* ── Divider ── */}
          <div className="h-px bg-border/60" />

          {/* ── Logistics / Shuttles Section ───────────────────────────────── */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-md bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
                <Bus size={13} className="text-rose-500" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/70">
                Shuttle Routes
              </span>
            </div>

            <div className="grid grid-cols-[1fr_28px] gap-2 px-1">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50">Route Name</Label>
              <span />
            </div>

            <AnimatePresence initial={false}>
              {shuttles.map((shuttle) => (
                <motion.div
                  key={shuttle.id}
                  initial={{ opacity: 0, y: -8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.96, transition: { duration: 0.15 } }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-[1fr_28px] gap-2 items-center"
                >
                  <Input
                    value={shuttle.routeName}
                    onChange={(e) => updateShuttle(shuttle.id, e.target.value)}
                    placeholder="e.g. Route A — Hotel → Venue"
                    className="h-8 text-sm bg-background border-border"
                  />
                  <button
                    onClick={() => removeShuttle(shuttle.id)}
                    className="h-7 w-7 flex items-center justify-center rounded-lg text-muted-foreground/40 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>

            <button
              onClick={addShuttle}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80 transition-colors w-fit pt-0.5"
            >
              <Plus size={13} />
              Add Route
            </button>
          </section>
        </div>

        {/* ── Footer ── */}
        <div className="px-6 py-4 border-t border-border/60 flex items-center justify-between shrink-0 bg-muted/20">
          <p className="text-[10px] text-muted-foreground/50 font-medium">
            {hotels.length} hotel{hotels.length !== 1 ? "s" : ""} · {shuttles.length} route{shuttles.length !== 1 ? "s" : ""}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-xs h-8"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={onClose}
              className="text-xs h-8 bg-foreground text-background hover:bg-foreground/90"
            >
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Plus, Trash2, UserPlus, Building2, Bus, Crown, Phone, Mail, Heart } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"

// ─── Constants (kept in sync with guest-edit-sheet) ───────────────────────────

const MEAL_OPTIONS     = ["Filet Mignon", "Salmon", "Vegan Risotto", "Kids Menu", "Chicken Supreme"] as const
const DIETARY_OPTIONS  = ["Dairy", "Gluten-Free", "Peanut", "Shellfish", "Vegan", "Halal", "Kosher", "Nut-Free"] as const
const RELATION_OPTIONS = ["Spouse", "Child, 0-3 yrs", "Child, 3-12 yrs", "Parent", "Sibling", "Friend", "Colleague", "Other"]
const HOTEL_OPTIONS    = ["Ritz-Carlton", "Marriott", "Other"]
const SHUTTLE_OPTIONS  = ["Route A", "Route B", "None"]
const NONE             = "__none__"

type RsvpStatus = "Attending" | "Pending" | "Declined"

interface FamilyMember {
  full_name: string
  relation: string
  meal_choice: string
  dietary_tags: string[]
  is_child: boolean
  age_group: "infant" | "child" | null
}

interface AddGuestModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: string
  onSuccess: () => void
}

// ─── RSVP Status Picker ────────────────────────────────────────────────────────

function StatusPicker({
  value,
  onChange,
}: {
  value: RsvpStatus
  onChange: (v: RsvpStatus) => void
}) {
  return (
    <div className="grid grid-cols-3 gap-1">
      {(["Attending", "Pending", "Declined"] as const).map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          className={`py-1.5 rounded-lg text-[10px] font-semibold border transition-all ${
            value === s
              ? s === "Attending"
                ? "bg-emerald-500 border-emerald-500 text-white shadow-sm"
                : s === "Declined"
                ? "bg-rose-500 border-rose-500 text-white shadow-sm"
                : "bg-amber-500 border-amber-500 text-white shadow-sm"
              : "bg-background border-border text-muted-foreground hover:bg-muted"
          }`}
        >
          {s}
        </button>
      ))}
    </div>
  )
}

// ─── Dietary Tag Picker ────────────────────────────────────────────────────────

function DietaryTagPicker({
  selected,
  onChange,
}: {
  selected: string[]
  onChange: (tags: string[]) => void
}) {
  const toggle = (tag: string) =>
    onChange(selected.includes(tag) ? selected.filter((t) => t !== tag) : [...selected, tag])

  return (
    <div className="flex flex-wrap gap-1">
      {DIETARY_OPTIONS.map((tag) => {
        const active = selected.includes(tag)
        return (
          <button
            key={tag}
            type="button"
            onClick={() => toggle(tag)}
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-all ${
              active
                ? "bg-rose-500 border-rose-500 text-white"
                : "bg-background border-border text-muted-foreground hover:border-rose-400/60 hover:text-rose-600"
            }`}
          >
            {tag}
          </button>
        )
      })}
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────────

export function AddGuestModal({ open, onOpenChange, eventId, onSuccess }: AddGuestModalProps) {
  const [primaryName,      setPrimaryName]      = useState("")
  const [primaryMeal,      setPrimaryMeal]      = useState("")
  const [primaryDietary,   setPrimaryDietary]   = useState<string[]>([])
  const [primaryStatus,    setPrimaryStatus]    = useState<RsvpStatus>("Pending")
  const [isVip,            setIsVip]            = useState(false)
  const [hotel,            setHotel]            = useState("")
  const [shuttle,          setShuttle]          = useState("")
  const [members,          setMembers]          = useState<FamilyMember[]>([])
  const [notes,            setNotes]            = useState("")
  const [phone,            setPhone]            = useState("")
  const [email,            setEmail]            = useState("")
  const [side,             setSide]             = useState<"bride" | "groom" | "mutual" | "">("")
  const [saving,           setSaving]           = useState(false)

  function reset() {
    setPrimaryName("")
    setPrimaryMeal("")
    setPrimaryDietary([])
    setPrimaryStatus("Pending")
    setIsVip(false)
    setHotel("")
    setShuttle("")
    setMembers([])
    setNotes("")
    setPhone("")
    setEmail("")
    setSide("")
  }

  function addMember() {
    setMembers((prev) => [
      ...prev,
    { full_name: "", relation: "", meal_choice: "", dietary_tags: [], is_child: false, age_group: null },
    ])
  }

  function removeMember(idx: number) {
    setMembers((prev) => prev.filter((_, i) => i !== idx))
  }

  function updateMember(idx: number, field: keyof FamilyMember, value: string | string[] | boolean | null) {
    setMembers((prev) =>
      prev.map((m, i) => {
        if (i !== idx) return m
        const updated = { ...m, [field]: value }
        if (field === "relation" && typeof value === "string") {
          const isInfant = value === "Child, 0-3 yrs"
          const isKid    = value === "Child, 3-12 yrs"
          updated.is_child  = isInfant || isKid
          updated.age_group = isInfant ? "infant" : isKid ? "child" : null
        }
        return updated
      })
    )
  }

  async function handleSave() {
    if (!primaryName.trim()) {
      toast.error("Primary guest name is required")
      return
    }

    setSaving(true)
    try {
      const supabase  = createClient()
      const party_id  = crypto.randomUUID()
      const hotelVal   = hotel   === NONE || hotel   === "" ? null : hotel
      const shuttleVal = shuttle === NONE || shuttle === "" ? null : shuttle

        const rows = [
            {
              event_id:           eventId,
              party_id,
                full_name:          primaryName.trim(),
          is_primary:         true,
          rsvp_status:        primaryStatus,
          meal_choice:        primaryMeal || null,
          dietary_tags:       primaryDietary.length > 0 ? primaryDietary : null,
          relation:           "Primary",
          hotel:              hotelVal,
          shuttle:            shuttleVal,
          is_vip:             isVip,
          notes:              notes.trim() || null,
          phone:              phone.trim() || null,
          email:              email.trim() || null,
              side:               side || null,
              is_child:           false,
              age_group:          null,
            },
          ...members
            .filter((m) => m.full_name.trim())
            .map((m) => ({
              event_id:     eventId,
                  party_id,
                  full_name:    m.full_name.trim(),
              is_primary:   false,
              rsvp_status:  primaryStatus,
              meal_choice:  m.meal_choice || null,
              dietary_tags: m.dietary_tags.length > 0 ? m.dietary_tags : null,
              relation:     m.relation || null,
              hotel:        hotelVal,
              shuttle:      shuttleVal,
              is_vip:       isVip,
              is_child:     m.is_child,
              age_group:    m.age_group ?? null,
              notes:        null,
              phone:        null,
              email:        null,
              side:               null,
            })),
      ]

      const { error } = await supabase.from("guests").insert(rows)
      if (error) {
        toast.error("Failed to save guests.", { description: error.message })
        throw error
      }

      reset()
      onOpenChange(false)
      onSuccess()
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent
        className="max-w-lg max-h-[90vh] overflow-y-auto p-0 gap-0 border-border/80 bg-card backdrop-blur-xl"
        aria-describedby={undefined}
      >
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/60 bg-muted/20">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-foreground/10 flex items-center justify-center">
              <UserPlus className="h-4 w-4 text-foreground/70" />
            </div>
            <DialogTitle className="text-sm font-bold tracking-tight">Add New Guest</DialogTitle>
          </div>
          <p className="text-[11px] text-muted-foreground/60 mt-1 ml-10.5">
              Fill in the primary guest and add party members or +1s below.
          </p>
        </DialogHeader>

        <div className="px-6 py-5 flex flex-col gap-5">

          {/* ── Primary Guest ──────────────────────────────────────────── */}
            <div className="flex flex-col gap-3">
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                Primary Guest
              </span>

              <div className="flex flex-col gap-1.5">
                <Label className="text-[11px] font-semibold text-muted-foreground">Full Name *</Label>
                <Input
                  value={primaryName}
                  onChange={(e) => setPrimaryName(e.target.value)}
                  placeholder="e.g. James Chapman"
                  className="h-8 text-xs"
                />
              </div>

            {/* RSVP Status */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-[11px] font-semibold text-muted-foreground">RSVP Status</Label>
              <StatusPicker value={primaryStatus} onChange={setPrimaryStatus} />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-[11px] font-semibold text-muted-foreground">Meal Choice</Label>
              <Select value={primaryMeal} onValueChange={setPrimaryMeal}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Select meal…" />
                </SelectTrigger>
                <SelectContent>
                  {MEAL_OPTIONS.map((m) => (
                    <SelectItem key={m} value={m} className="text-xs">{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-[11px] font-semibold text-muted-foreground">Dietary Tags</Label>
              <DietaryTagPicker selected={primaryDietary} onChange={setPrimaryDietary} />
            </div>

            {/* VIP Toggle */}
            <div className={`flex items-center justify-between px-3 py-2.5 rounded-xl border transition-all ${isVip ? "border-amber-400/60 bg-amber-500/8" : "border-border/60 bg-muted/20"}`}>
              <div className="flex items-center gap-2">
                <Crown className={`h-3.5 w-3.5 shrink-0 ${isVip ? "text-amber-500" : "text-muted-foreground/40"}`} />
                <div>
                  <p className={`text-[11px] font-semibold leading-none ${isVip ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}>VIP Guest</p>
                  <p className="text-[10px] text-muted-foreground/50 mt-0.5">All party members inherit VIP status</p>
                </div>
              </div>
              <Switch
                checked={isVip}
                onCheckedChange={setIsVip}
                className={isVip ? "data-[state=checked]:bg-amber-500" : ""}
              />
            </div>
          </div>

          {/* ── Logistics ─────────────────────────────────────────────── */}
          <div className="flex flex-col gap-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
              Logistics
            </span>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Building2 className="h-3 w-3" /> Hotel
                </Label>
                <Select value={hotel || NONE} onValueChange={(v) => setHotel(v === NONE ? "" : v)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Not assigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE} className="text-xs text-muted-foreground">— Not assigned —</SelectItem>
                    {HOTEL_OPTIONS.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">{h}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Bus className="h-3 w-3" /> Shuttle Route
                </Label>
                <Select value={shuttle || NONE} onValueChange={(v) => setShuttle(v === NONE ? "" : v)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Not assigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE} className="text-xs text-muted-foreground">— Not assigned —</SelectItem>
                    {SHUTTLE_OPTIONS.map((r) => (
                      <SelectItem key={r} value={r} className="text-xs">{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* ── Contact & Details ─────────────────────────────────── */}
          <div className="flex flex-col gap-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
              Contact &amp; Details
            </span>

            {/* Phone + Email */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Phone className="h-3 w-3" /> Phone
                </Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+90 555 000 00 00"
                  className="h-8 text-xs"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Mail className="h-3 w-3" /> Email
                </Label>
                <Input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="guest@example.com"
                  className="h-8 text-xs"
                />
              </div>
            </div>

            {/* Side */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                <Heart className="h-3 w-3" /> Side
              </Label>
              <Select value={side || "__none__"} onValueChange={(v) => setSide(v === "__none__" ? "" : v as "bride" | "groom" | "mutual")}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="— Not specified —" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__" className="text-xs text-muted-foreground">— Not specified —</SelectItem>
                  <SelectItem value="bride" className="text-xs">Bride Side</SelectItem>
                  <SelectItem value="groom" className="text-xs">Groom Side</SelectItem>
                  <SelectItem value="mutual" className="text-xs">Mutual</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* ── Family Members ─────────────────────────────────────────── */}
          {members.length > 0 && (
            <div className="flex flex-col gap-3">
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                Party Members
              </span>
              <AnimatePresence initial={false}>
                {members.map((member, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.97 }}
                    transition={{ duration: 0.18 }}
                    className="rounded-xl border border-border/60 bg-muted/20 p-3 flex flex-col gap-2.5 relative"
                  >
                    <button
                      type="button"
                      onClick={() => removeMember(idx)}
                      className="absolute top-2.5 right-2.5 h-5 w-5 rounded-full border border-border/50 bg-background flex items-center justify-center hover:border-rose-400/60 hover:bg-rose-500/10 transition-all"
                    >
                      <Trash2 className="h-2.5 w-2.5 text-muted-foreground hover:text-rose-500" />
                    </button>

                      {/* Name + Relation */}
                      <div className="grid grid-cols-2 gap-2.5 pr-6">
                        <div className="flex flex-col gap-1">
                          <Label className="text-[10px] font-semibold text-muted-foreground">Full Name</Label>
                          <Input
                            value={member.full_name}
                            onChange={(e) => updateMember(idx, "full_name", e.target.value)}
                            placeholder="Name"
                            className="h-7 text-xs"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label className="text-[10px] font-semibold text-muted-foreground">Relation</Label>
                          <Select
                            value={member.relation || NONE}
                            onValueChange={(v) => {
                              const rel = v === NONE ? "" : v
                              updateMember(idx, "relation", rel)
                            }}
                          >
                            <SelectTrigger className="h-7 text-xs">
                              <SelectValue placeholder="— None —" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={NONE} className="text-xs text-muted-foreground">— None —</SelectItem>
                              {RELATION_OPTIONS.map((r) => (
                                <SelectItem key={r} value={r} className="text-xs">{r}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* RSVP inherit badge */}
                      <div className="flex items-center gap-1.5">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-semibold border leading-none ${
                          primaryStatus === "Attending"
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                            : primaryStatus === "Declined"
                            ? "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
                            : "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400"
                        }`}>
                          {primaryStatus}
                        </span>
                        <span className="text-[9px] text-muted-foreground/50 font-medium">Inherits Primary Status</span>
                      </div>

                    {/* Meal */}
                    <div className="flex flex-col gap-1">
                      <Label className="text-[10px] font-semibold text-muted-foreground">Meal</Label>
                      <Select
                        value={member.meal_choice || NONE}
                        onValueChange={(v) => updateMember(idx, "meal_choice", v === NONE ? "" : v)}
                      >
                        <SelectTrigger className="h-7 text-xs">
                          <SelectValue placeholder="— None —" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE} className="text-xs text-muted-foreground">— None —</SelectItem>
                          {MEAL_OPTIONS.map((m) => (
                            <SelectItem key={m} value={m} className="text-xs">{m}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Dietary */}
                    <div className="flex flex-col gap-1">
                      <Label className="text-[10px] font-semibold text-muted-foreground">Dietary</Label>
                      <DietaryTagPicker
                        selected={member.dietary_tags}
                        onChange={(tags) => updateMember(idx, "dietary_tags", tags)}
                      />
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}

            {/* Add member button */}
            <button
              type="button"
              onClick={addMember}
              className="flex items-center gap-2 w-full py-2 rounded-xl border border-dashed border-border/60 text-muted-foreground hover:border-foreground/40 hover:text-foreground transition-colors text-xs font-medium justify-center"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Party Member
            </button>

            {/* ── Notes ─────────────────────────────────────────────────── */}
            <div className="flex flex-col gap-3">
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                Notes
              </span>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any notes about this guest…"
                className="text-xs resize-none min-h-[72px]"
                rows={3}
              />
            </div>
        </div>

        {/* ── Footer ──────────────────────────────────────────────────── */}
        <div className="px-6 pb-5 pt-3 border-t border-border/60 bg-muted/10 flex items-center justify-between gap-3">
          <p className="text-[10px] text-muted-foreground/50">
            {1 + members.filter((m) => m.full_name.trim()).length} guest
            {1 + members.filter((m) => m.full_name.trim()).length > 1 ? "s" : ""} will be added
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="text-xs h-8"
              onClick={() => { reset(); onOpenChange(false) }}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="text-xs h-8 bg-foreground text-background hover:opacity-90"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save Guests"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

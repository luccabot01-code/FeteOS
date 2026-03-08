"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Building2, Bus, X, Save, Plus, Trash2, Loader2,
    Crown, User, Users, Phone, Mail, Heart,
} from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"

// ─── Types ────────────────────────────────────────────────────────────────────

export type EditableGuestRow = {
  id: string
  party_id: string
  event_id: string
  full_name: string
  party_name?: string | null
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
  relation: string | null
  is_primary: boolean
  is_vip: boolean
}

// Internal mutable state per member row
type MemberDraft = EditableGuestRow & {
  _dirty: boolean
  _deleting: boolean
  _saving: boolean
  _isNew: boolean
}

interface GuestEditSheetProps {
  guest: EditableGuestRow | null
  partyMembers?: EditableGuestRow[]
  onClose: () => void
  onSaved: (updated: EditableGuestRow[]) => void
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MEAL_OPTIONS    = ["Filet Mignon", "Salmon", "Vegan Risotto", "Kids Menu", "Chicken Supreme"] as const
const DIETARY_OPTIONS = ["Dairy", "Gluten-Free", "Peanut", "Shellfish", "Vegan", "Halal", "Kosher", "Nut-Free"] as const
const HOTEL_OPTIONS   = ["Ritz-Carlton", "Marriott", "Other"]
const SHUTTLE_OPTIONS = ["Route A", "Route B", "None"]
const RELATION_OPTIONS = ["Spouse", "Child, 0-3 yrs", "Child, 3-12 yrs", "Parent", "Sibling", "Friend", "Colleague", "Other"]
const NONE = "__none__"

// ─── Sub-components ───────────────────────────────────────────────────────────

const STATUS_STYLES: Record<string, string> = {
  Attending: "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400",
  Pending:   "bg-amber-500/10  border-amber-500/20  text-amber-600  dark:text-amber-400",
  Declined:  "bg-rose-500/10   border-rose-500/20   text-rose-600   dark:text-rose-400",
}

function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 my-1">
      <div className="h-px flex-1 bg-border/50" />
      <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/50">{label}</span>
      <div className="h-px flex-1 bg-border/50" />
    </div>
  )
}

function DietaryTagPicker({ selected, onChange }: { selected: string[]; onChange: (tags: string[]) => void }) {
  const toggle = (tag: string) =>
    onChange(selected.includes(tag) ? selected.filter((t) => t !== tag) : [...selected, tag])

  // Merge DB tags not in the standard list so they still render as active
  const unknownTags = selected.filter((t) => !(DIETARY_OPTIONS as readonly string[]).includes(t))
  const allOptions = [...DIETARY_OPTIONS, ...unknownTags]

  return (
    <div className="flex flex-wrap gap-1.5">
      {allOptions.map((tag) => {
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

function StatusPicker({ value, onChange }: { value: "Attending" | "Pending" | "Declined"; onChange: (v: "Attending" | "Pending" | "Declined") => void }) {
  return (
    <div className="grid grid-cols-3 gap-1">
      {(["Attending", "Pending", "Declined"] as const).map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          className={`py-1.5 rounded-lg text-[10px] font-semibold border transition-all ${
            value === s
              ? s === "Attending" ? "bg-emerald-500 border-emerald-500 text-white shadow-sm"
                : s === "Declined" ? "bg-rose-500 border-rose-500 text-white shadow-sm"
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

// ─── Member Editor Row ─────────────────────────────────────────────────────────

function MemberEditorRow({
  member,
  primaryStatus,
  isOnly,
  onChange,
  onRemove,
}: {
  member: MemberDraft
  primaryStatus: "Attending" | "Pending" | "Declined"
  isOnly: boolean
  onChange: (patch: Partial<MemberDraft>) => void
  onRemove: () => void
}) {
  const initials = member.full_name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join("")

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4, height: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-xl border bg-muted/10 overflow-hidden ${
        member._dirty ? "border-amber-400/40 bg-amber-500/5" : "border-border/50"
      }`}
    >
      {/* Member header row */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border/30">
        <div className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${
          member.is_primary
            ? "bg-foreground text-background"
            : "bg-muted border border-border/50 text-muted-foreground"
        }`}>
          {member._saving
            ? <Loader2 className="h-3 w-3 animate-spin" />
            : initials || <User className="h-3 w-3" />
          }
        </div>

        {/* Name field */}
        <Input
          value={member.full_name}
          onChange={(e) => onChange({ full_name: e.target.value, _dirty: true })}
          placeholder="Full name…"
          className="h-7 text-xs flex-1 min-w-0 border-transparent bg-transparent px-1 focus-visible:ring-0 focus-visible:border-border/50 font-medium"
        />

        <div className="flex items-center gap-1 shrink-0">
          {member.is_primary && (
            <span className="flex items-center gap-0.5 text-[9px] font-bold text-amber-500 border border-amber-400/30 bg-amber-500/10 px-1.5 py-0.5 rounded-full">
              <Crown className="h-2.5 w-2.5" /> Primary
            </span>
          )}
          {member._dirty && !member._saving && (
            <span className="text-[9px] font-semibold text-amber-500 border border-amber-400/30 bg-amber-500/10 px-1.5 py-0.5 rounded-full">
              Unsaved
            </span>
          )}
          {!member.is_primary && !isOnly && (
              <button
                type="button"
                onClick={onRemove}
                disabled={member._deleting}
                className="h-6 w-6 rounded-md border border-rose-200/60 bg-background flex items-center justify-center hover:bg-rose-50 hover:border-rose-400 transition-colors disabled:opacity-40"
                title="Remove from party"
              >
                {member._deleting
                  ? <Loader2 className="h-3 w-3 animate-spin text-rose-400" />
                  : <Trash2 className="h-3 w-3 text-rose-400" />
                }
              </button>
            )}
        </div>
      </div>

      {/* Editable fields grid */}
      <div className="px-3 py-2.5 flex flex-col gap-2.5">
        {/* RSVP */}
        <div className="flex flex-col gap-1">
          <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/50">RSVP</span>
          {member.is_primary ? (
            <StatusPicker value={member.rsvp_status} onChange={(v) => onChange({ rsvp_status: v, _dirty: true })} />
          ) : (
            <div className="flex items-center gap-1.5 py-0.5">
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-semibold border leading-none ${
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
          )}
        </div>

          {/* Meal + Relation row */}
            <div className={`grid gap-2 ${member.is_primary ? "grid-cols-1" : "grid-cols-2"}`}>
              <div className="flex flex-col gap-1">
                <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/50">Meal</span>
                <Select
                  value={member.meal_choice ?? NONE}
                  onValueChange={(v) => onChange({ meal_choice: v === NONE ? null : v, _dirty: true })}
                >
                  <SelectTrigger className="h-7 text-[11px]">
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE} className="text-[11px] text-muted-foreground">— None —</SelectItem>
                    {member.meal_choice && !(MEAL_OPTIONS as readonly string[]).includes(member.meal_choice) && (
                      <SelectItem key={member.meal_choice} value={member.meal_choice} className="text-[11px]">{member.meal_choice}</SelectItem>
                    )}
                    {MEAL_OPTIONS.map((m) => (
                      <SelectItem key={m} value={m} className="text-[11px]">{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {!member.is_primary && (
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/50">Relation</span>
                  <Select
                    value={member.relation ?? NONE}
                      onValueChange={(v) => {
                        const rel = v === NONE ? null : v
                        const isInfant = rel === "Child, 0-3 yrs"
                        const isKid    = rel === "Child, 3-12 yrs"
                        const isChild  = isInfant || isKid
                        const age_group: "infant" | "child" | null = isInfant ? "infant" : isKid ? "child" : null
                        onChange({ relation: rel, is_child: isChild, age_group, _dirty: true })
                      }}
                  >
                    <SelectTrigger className="h-7 text-[11px]">
                      <SelectValue placeholder="—" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE} className="text-[11px] text-muted-foreground">— None —</SelectItem>
                      {member.relation && !RELATION_OPTIONS.includes(member.relation) && (
                        <SelectItem key={member.relation} value={member.relation} className="text-[11px]">{member.relation}</SelectItem>
                      )}
                      {RELATION_OPTIONS.map((r) => (
                        <SelectItem key={r} value={r} className="text-[11px]">{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

        {/* Dietary */}
        <div className="flex flex-col gap-1">
          <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/50">Dietary</span>
          <DietaryTagPicker
            selected={member.dietary_tags ?? []}
            onChange={(tags) => onChange({ dietary_tags: tags.length > 0 ? tags : null, _dirty: true })}
          />
        </div>
      </div>
    </motion.div>
  )
}

// ─── Main component ────────────────────────────────────────────────────────────

export function GuestEditSheet({ guest, partyMembers = [], onClose, onSaved }: GuestEditSheetProps) {
  const [members, setMembers] = useState<MemberDraft[]>([])
  const [globalSaving, setGlobalSaving] = useState(false)

  // Logistics form (applies to the whole party / primary guest)
  const [hotel,   setHotel]   = useState<string | null>(null)
  const [shuttle, setShuttle] = useState<string | null>(null)
  const [logisticsDirty, setLogisticsDirty] = useState(false)

  // VIP state
  const [isVip, setIsVip] = useState(false)
  const [vipDirty, setVipDirty] = useState(false)

  // Notes state (applies to primary guest)
  const [notes, setNotes] = useState<string>("")
  const [notesDirty, setNotesDirty] = useState(false)

  // Contact & extra fields (primary guest)
    const [phone, setPhone] = useState<string>("")
    const [email, setEmail] = useState<string>("")
    const [side, setSide] = useState<"bride" | "groom" | "mutual" | null>(null)
    const [extraDirty, setExtraDirty] = useState(false)

  // Build initial member drafts when guest changes
  useEffect(() => {
    if (!guest) { setMembers([]); return }

    const primary: MemberDraft = {
      ...guest,
      _dirty: false,
      _deleting: false,
      _saving: false,
      _isNew: false,
    }
    const others: MemberDraft[] = partyMembers
      .filter((m) => m.id !== guest.id)
      .map((m) => ({
        ...m,
        _dirty: false,
        _deleting: false,
        _saving: false,
        _isNew: false,
      }))

    setMembers([primary, ...others])
    setHotel(guest.hotel)
    setShuttle(guest.shuttle)
    setLogisticsDirty(false)
    setIsVip(guest.is_vip ?? false)
    setVipDirty(false)
      setNotes(guest.notes ?? "")
      setNotesDirty(false)
        setPhone(guest.phone ?? "")
        setEmail(guest.email ?? "")
        setSide(guest.side ?? null)
        setExtraDirty(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guest?.id])

  if (!guest) return null

  // ── Helpers ────────────────────────────────────────────────────────────────

  function patchMember(id: string, patch: Partial<MemberDraft>) {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  }

  function addNewMember() {
    const newId = `new-${crypto.randomUUID()}`
    const newMember: MemberDraft = {
      id: newId,
      party_id:  guest.party_id,
      event_id:  guest.event_id,
      full_name: "",
      rsvp_status: "Pending",
      meal_choice: null,
      dietary_tags: null,
      hotel: null,
      shuttle: null,
      relation: null,
      is_primary: false,
      is_vip: isVip,
      is_child: false,
      age_group: null,
      notes: "",
      phone: "",
      email: "",
      side: null,
      rsvp_at: null,
      _dirty: true,
      _deleting: false,
      _saving: false,
      _isNew: true,
    }
    setMembers((prev) => [...prev, newMember])
  }

  async function removeMember(member: MemberDraft) {
    if (member._isNew) {
      // Not yet in DB — just remove from local state
      setMembers((prev) => prev.filter((m) => m.id !== member.id))
      return
    }
    patchMember(member.id, { _deleting: true })
    const supabase = createClient()
    const { error } = await supabase.from("guests").delete().eq("id", member.id)
    if (error) {
      toast.error(`Failed to remove ${member.full_name}`, { description: error.message })
      patchMember(member.id, { _deleting: false })
    } else {
      setMembers((prev) => prev.filter((m) => m.id !== member.id))
    }
  }

  // ── Bulk Save ─────────────────────────────────────────────────────────────

      async function handleSaveAll() {
        const primaryStatus = (members.find((m) => m.is_primary) ?? members[0])?.rsvp_status ?? "Pending"
      const dirtyMembers = members.filter((m) => m._dirty)
        if (dirtyMembers.length === 0 && !logisticsDirty && !vipDirty && !notesDirty && !extraDirty) {
          onClose()
          return
        }

    setGlobalSaving(true)
    const supabase = createClient()
    const saved: EditableGuestRow[] = []

    try {
      // ── Insert new members ──────────────────────────────────────────────
      const newMembers = dirtyMembers.filter((m) => m._isNew)
      if (newMembers.length > 0) {
          const inserts = newMembers
            .filter((m) => m.full_name.trim() !== "")
                  .map((m) => ({
                    party_id:           m.party_id,
                    event_id:           m.event_id,
                    full_name:          m.full_name.trim(),
                    rsvp_status:        primaryStatus,
                    meal_choice:        m.meal_choice,
                    dietary_tags:       m.dietary_tags,
                    relation:           m.is_primary ? "Primary" : m.relation,
                      hotel:              null,
                      shuttle:            null,
                      is_primary:         false,
                      is_vip:             isVip,
                      is_child:           m.is_child ?? false,
                      age_group:          m.age_group ?? null,
                      notes:              null,
                      phone:              null,
                      email:              null,
                      side:               null,
                      rsvp_at:            null,
                  }))

        if (inserts.length > 0) {
          const { data: inserted, error } = await supabase
            .from("guests")
            .insert(inserts)
              .select("id,party_id,event_id,full_name,rsvp_status,meal_choice,dietary_tags,hotel,shuttle,relation,is_primary,is_vip,is_child,age_group,notes,phone,email,side,rsvp_at")

          if (error) throw error
          if (inserted) saved.push(...(inserted as EditableGuestRow[]))
        }
      }

        // ── Update existing dirty members ───────────────────────────────────
        const existingDirty = dirtyMembers.filter((m) => !m._isNew)
        await Promise.all(
          existingDirty.map(async (m) => {
            patchMember(m.id, { _saving: true })
                const { error } = await supabase
                  .from("guests")
                  .update({
                    full_name:    m.full_name.trim(),
                    rsvp_status:  m.is_primary ? m.rsvp_status : primaryStatus,
                    meal_choice:  m.meal_choice,
                    dietary_tags: m.dietary_tags && m.dietary_tags.length > 0 ? m.dietary_tags : null,
                    relation:     m.is_primary ? "Primary" : m.relation,
                    is_child:     m.is_child ?? false,
                    age_group:    m.age_group ?? null,
                  })
                  .eq("id", m.id)

            if (error) throw error
            patchMember(m.id, { _saving: false, _dirty: false })
            saved.push(m)
          })
        )

        // ── Propagate primary RSVP status to ALL non-primary party members ──
        await supabase
          .from("guests")
          .update({ rsvp_status: primaryStatus })
          .eq("party_id", guest.party_id)
          .eq("is_primary", false)

      // ── Update logistics (hotel + shuttle) for ALL party members ────────
      if (logisticsDirty) {
        const { error } = await supabase
          .from("guests")
          .update({ hotel, shuttle })
          .eq("party_id", guest.party_id)

        if (error) throw error
        setLogisticsDirty(false)
      }

        // ── Update VIP status for ALL party members ───────────────────────
        if (vipDirty) {
          const { error } = await supabase
            .from("guests")
            .update({ is_vip: isVip })
            .eq("party_id", guest.party_id)

          if (error) throw error
          setVipDirty(false)
        }

          // ── Update notes for primary guest ────────────────────────────────
          if (notesDirty) {
            const { error } = await supabase
              .from("guests")
              .update({ notes: notes.trim() || null })
              .eq("id", guest.id)

            if (error) throw error
            setNotesDirty(false)
          }

            // ── Update extra fields for primary guest ────────────────────────
              if (extraDirty) {
                const { error } = await supabase
                  .from("guests")
                  .update({
                    phone: phone.trim() || null,
                    email: email.trim() || null,
                    side:  side,
                  })
                  .eq("id", guest.id)

                if (error) throw error
                setExtraDirty(false)
              }

      onSaved(saved)
      onClose()
    } catch (err: unknown) {
      console.error(err)
      const msg = err instanceof Error ? err.message : "Unknown error"
      toast.error("Save failed", { description: msg })
      members.forEach((m) => patchMember(m.id, { _saving: false }))
    } finally {
      setGlobalSaving(false)
    }
  }

  // ── Derived ───────────────────────────────────────────────────────────────
  const primaryMember  = members.find((m) => m.is_primary) ?? members[0]
    const dirtyCount     = members.filter((m) => m._dirty).length + (logisticsDirty ? 1 : 0) + (vipDirty ? 1 : 0) + (notesDirty ? 1 : 0) + (extraDirty ? 1 : 0)
  const initials       = primaryMember?.full_name
    .split(" ").filter(Boolean).slice(0, 2).map((n) => n[0].toUpperCase()).join("") ?? "?"

  return (
    <Sheet open={!!guest} onOpenChange={(v) => { if (!v) onClose() }}>
      <SheetContent
        side="right"
        className="w-[440px] sm:max-w-[460px] p-0 flex flex-col overflow-hidden border-l border-border/80 bg-card backdrop-blur-xl"
      >
        {/* ── Header ─────────────────────────────────────────────────────── */}
        <SheetHeader className="px-5 pt-5 pb-4 border-b border-border/60 bg-muted/10 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="h-9 w-9 rounded-full bg-foreground flex items-center justify-center shrink-0">
                <span className="text-[11px] font-bold text-background">{initials}</span>
              </div>
              <div className="min-w-0">
                  <SheetTitle className="text-sm font-bold tracking-tight truncate">
                    {guest.full_name}
                  </SheetTitle>
                  <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                    {members.length === 1 ? "Solo Guest" : "Group Management Center"}
                  </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="h-7 w-7 rounded-full border border-border/50 bg-background flex items-center justify-center hover:bg-muted transition-colors shrink-0 mt-0.5"
            >
              <X className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </div>

          {/* Party meta */}
            <div className="flex items-center gap-2 mt-2 ml-11">
              <span className="flex items-center gap-1 text-[10px] font-semibold text-muted-foreground/60">
                <Users className="h-3 w-3" />
                {members.length === 1 ? "Solo Guest" : `Group · ${members.length} members`}
              </span>
            {dirtyCount > 0 && (
              <span className="text-[10px] font-semibold text-amber-500 border border-amber-400/30 bg-amber-500/10 px-1.5 py-0.5 rounded-full">
                {dirtyCount} unsaved change{dirtyCount !== 1 ? "s" : ""}
              </span>
            )}
          </div>

          {/* VIP Toggle */}
          <div className={`flex items-center justify-between mt-2 ml-11 px-3 py-2 rounded-xl border transition-all ${isVip ? "border-amber-400/60 bg-amber-500/5" : "border-border/40 bg-muted/20"}`}>
            <div className="flex items-center gap-2">
              <Crown className={`h-3.5 w-3.5 shrink-0 ${isVip ? "text-amber-500" : "text-muted-foreground/40"}`} />
              <div>
                <p className={`text-[11px] font-semibold leading-none ${isVip ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}>VIP Guest</p>
                <p className="text-[10px] text-muted-foreground/50 mt-0.5">Applies to all party members</p>
              </div>
            </div>
            <Switch
              checked={isVip}
              onCheckedChange={(v) => { setIsVip(v); setVipDirty(true) }}
              className={isVip ? "data-[state=checked]:bg-amber-500" : ""}
            />
          </div>
        </SheetHeader>

        {/* ── Scrollable body ─────────────────────────────────────────────── */}
        <ScrollArea className="flex-1 min-h-0">
          <div className="px-5 py-4 flex flex-col gap-4">

              {/* ── Party Members (editable) ─────────────────────────────── */}
              <section className="flex flex-col gap-2">
                <Divider label={members.length === 1 ? "Guest Details" : "Group Members"} />
                <AnimatePresence initial={false}>
                    {members.map((member) => (
                      <MemberEditorRow
                        key={member.id}
                        member={member}
                        primaryStatus={primaryMember?.rsvp_status ?? "Pending"}
                        isOnly={members.length === 1}
                        onChange={(patch) => patchMember(member.id, patch)}
                        onRemove={() => removeMember(member)}
                      />
                  ))}
              </AnimatePresence>

                {/* Add member button */}
                <button
                  type="button"
                  onClick={addNewMember}
                  className="flex items-center justify-center gap-1.5 w-full py-2 rounded-xl border border-dashed border-border/60 text-[11px] font-semibold text-muted-foreground hover:border-foreground/30 hover:text-foreground hover:bg-muted/30 transition-all"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Member to Group
                </button>
            </section>

            {/* ── Logistics (applies to primary) ───────────────────────── */}
            <section className="flex flex-col gap-3">
              <Divider label={members.length > 1 ? `Logistics · ${primaryMember?.full_name ?? "Primary"}` : "Logistics"} />

              <div className="flex flex-col gap-1.5">
                <Label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Building2 className="h-3 w-3" /> Hotel
                </Label>
                <Select
                  value={hotel ?? NONE}
                  onValueChange={(v) => { setHotel(v === NONE ? null : v); setLogisticsDirty(true) }}
                >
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
                <Select
                  value={shuttle ?? NONE}
                  onValueChange={(v) => { setShuttle(v === NONE ? null : v); setLogisticsDirty(true) }}
                >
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
              </section>

              {/* ── Contact & Details (primary guest) ────────────────── */}
              <section className="flex flex-col gap-3">
                <Divider label={members.length > 1 ? `Contact & Details · ${primaryMember?.full_name ?? "Primary"}` : "Contact & Details"} />

                {/* Phone + Email */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                      <Phone className="h-3 w-3" /> Phone
                    </Label>
                    <Input
                      value={phone}
                      onChange={(e) => { setPhone(e.target.value); setExtraDirty(true) }}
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
                      onChange={(e) => { setEmail(e.target.value); setExtraDirty(true) }}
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
                  <Select
                    value={side ?? NONE}
                    onValueChange={(v) => { setSide(v === NONE ? null : v as "bride" | "groom" | "mutual"); setExtraDirty(true) }}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="— Not specified —" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE} className="text-xs text-muted-foreground">— Not specified —</SelectItem>
                      <SelectItem value="bride" className="text-xs">Bride Side</SelectItem>
                      <SelectItem value="groom" className="text-xs">Groom Side</SelectItem>
                      <SelectItem value="mutual" className="text-xs">Mutual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                </section>
              <section className="flex flex-col gap-3">
                <Divider label={members.length > 1 ? `Notes · ${primaryMember?.full_name ?? "Primary"}` : "Notes"} />
                <div className="flex flex-col gap-1.5">
                  <Label className="text-[11px] font-semibold text-muted-foreground">
                    Internal note (not visible to guest)
                  </Label>
                  <Textarea
                    value={notes}
                    onChange={(e) => { setNotes(e.target.value); setNotesDirty(true) }}
                    placeholder="Add a note…"
                    rows={3}
                    className="text-xs resize-none"
                  />
                </div>
              </section>

            </div>
          </ScrollArea>

        {/* ── Footer ──────────────────────────────────────────────────────── */}
        <div className="px-5 pb-5 pt-3 border-t border-border/60 bg-muted/10 shrink-0 flex items-center justify-between gap-3">
            <p className="text-[10px] text-muted-foreground/50 leading-snug">
              {dirtyCount > 0
                ? `${dirtyCount} pending change${dirtyCount !== 1 ? "s" : ""} across ${members.length} ${members.length === 1 ? "member" : "group members"}`
                : "No pending changes."}
            </p>
          <Button
            size="sm"
            className="text-xs h-8 bg-foreground text-background hover:opacity-90 gap-1.5 shrink-0"
            onClick={handleSaveAll}
            disabled={globalSaving}
          >
            {globalSaving
              ? <Loader2 className="h-3 w-3 animate-spin" />
              : <Save className="h-3 w-3" />
            }
            {globalSaving ? "Saving…" : dirtyCount > 0 ? `Save ${dirtyCount} Change${dirtyCount !== 1 ? "s" : ""}` : "Close"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

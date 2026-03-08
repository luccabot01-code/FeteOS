"use client"

import { useState, useEffect, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import { RSVP, SeatingTable } from "@/lib/types"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus, Users, CheckCircle2, GripVertical, Trash2, X, UserCheck } from "lucide-react"

interface SeatingChartDashboardProps {
  rsvps: RSVP[]
  eventId: string
}

// guestTableMap: guestId → tableId. Not in map = unseated.
type GuestTableMap = Record<string, string>

// ── Draggable Guest Card ─────────────────────────────────────────────────────
function GuestCard({
  guest,
  onDragStart,
  isDragging,
  showRemove,
  onRemove,
}: {
  guest: RSVP
  onDragStart?: (e: React.DragEvent) => void
  isDragging?: boolean
  showRemove?: boolean
  onRemove?: () => void
}) {
  const accGuests = (guest.accompanying_guests ?? []) as Array<{
    firstName?: string
    lastName?: string
    isChild?: boolean
    ageRange?: string
  }>

  return (
    <div
      draggable={!!onDragStart}
      onDragStart={onDragStart}
      className={`flex items-start gap-1.5 px-2.5 py-2 bg-card border rounded-lg select-none group/card
        ${onDragStart ? "cursor-grab active:cursor-grabbing hover:shadow-md hover:border-primary/40" : ""}
        ${isDragging ? "opacity-30" : "opacity-100"}
        transition-all duration-100
      `}
    >
      {onDragStart && <GripVertical className="h-3.5 w-3.5 text-muted-foreground/40 flex-shrink-0 mt-0.5" />}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-medium text-[13px] leading-tight truncate max-w-[160px]">{guest.guest_name}</span>
          {guest.number_of_guests > 1 && (
            <span className="text-[10px] text-muted-foreground bg-muted px-1.5 rounded-full leading-[18px] shrink-0">
              ×{guest.number_of_guests}
            </span>
          )}
        </div>
        {accGuests.length > 0 && (
          <div className="mt-0.5 space-y-0.5">
            {accGuests.map((g, i) => {
              const name = [g.firstName, g.lastName].filter(Boolean).join(" ") || `Guest ${i + 1}`
              return (
                <div key={i} className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <span className="opacity-40">└</span>
                  <span className="truncate">{name}</span>
                  {g.isChild && (
                    <span className="border rounded px-1 text-[9px] leading-[14px] text-muted-foreground shrink-0">
                      child
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        )}
        {guest.has_plusone && guest.plusone_name && accGuests.length === 0 && (
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
            <span className="opacity-40">└</span>
            <span className="truncate">{guest.plusone_name}</span>
          </div>
        )}
      </div>
      {showRemove && onRemove && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove() }}
          className="flex-shrink-0 opacity-0 group-hover/card:opacity-100 transition-opacity p-0.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive ml-auto"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

// ── Table Card (droppable) ───────────────────────────────────────────────────
function TableCard({
  table,
  guests,
  onRemoveGuest,
  onDelete,
  onGuestDragStart,
  onDrop,
  dragOverTableId,
  onDragEnter,
  onDragLeave,
}: {
  table: SeatingTable
  guests: RSVP[]
  onRemoveGuest: (guestId: string) => void
  onDelete: (id: string) => void
  onGuestDragStart: (e: React.DragEvent, guest: RSVP) => void
  onDrop: (e: React.DragEvent) => void
  dragOverTableId: string | null
  onDragEnter: () => void
  onDragLeave: () => void
}) {
  const seatedCount = guests.reduce((s, g) => s + (g.number_of_guests || 1), 0)
  const isFull = seatedCount >= table.capacity
  const isOver = dragOverTableId === table.id
  const pct = table.capacity > 0 ? Math.min(seatedCount / table.capacity, 1) : 0
  const dragCounterRef = useRef(0)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
  }

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    dragCounterRef.current++
    if (dragCounterRef.current === 1) onDragEnter()
  }

  const handleDragLeave = (e: React.DragEvent) => {
    dragCounterRef.current--
    if (dragCounterRef.current === 0) onDragLeave()
  }

  const handleDrop = (e: React.DragEvent) => {
    dragCounterRef.current = 0
    onDrop(e)
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-table-id={table.id}
      className={`flex flex-col border-2 rounded-xl bg-card shadow-sm transition-colors duration-100
        ${isOver ? "border-primary bg-primary/5" : isFull ? "border-border" : "border-border hover:border-muted-foreground/30"}
      `}
    >
      {/* Header */}
      <div className="px-3 pt-3 pb-2 border-b bg-muted/20 rounded-t-xl">
        {table.category && (
          <span className="text-[10px] uppercase font-bold tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-full inline-block mb-1.5">
            {table.category}
          </span>
        )}
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold text-sm truncate">{table.name}</h3>
          <div className="flex items-center gap-1 shrink-0">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium tabular-nums
              ${isFull ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}>
              {seatedCount}/{table.capacity}
            </span>
            <button
              onClick={() => onDelete(table.id)}
              className="h-6 w-6 flex items-center justify-center rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <div className="mt-2 h-1 rounded-full bg-muted overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${isFull ? "bg-destructive" : "bg-primary"}`}
            style={{ width: `${pct * 100}%` }}
          />
        </div>
      </div>

        {/* Drop zone */}
        <div className="p-2 min-h-[80px] max-h-[260px] overflow-y-auto flex flex-col gap-1.5 relative">
        {guests.length === 0 && !isOver && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground/60 italic pointer-events-none select-none">
            Drop guests here
          </div>
        )}
        {isOver && guests.length === 0 && (
          <div className="absolute inset-0 m-2 border-2 border-dashed border-primary/50 rounded-lg flex items-center justify-center pointer-events-none">
            <span className="text-xs text-primary font-medium">Release to seat</span>
          </div>
        )}
        {guests.map((guest) => (
          <GuestCard
            key={guest.id}
            guest={guest}
            onDragStart={(e) => onGuestDragStart(e, guest)}
            showRemove
            onRemove={() => onRemoveGuest(guest.id)}
          />
        ))}
        {isOver && guests.length > 0 && (
          <div className="border-2 border-dashed border-primary/40 rounded-lg h-10 flex items-center justify-center mt-0.5 pointer-events-none">
            <span className="text-xs text-primary/70">Release here</span>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────────────
export function SeatingChartDashboard({ rsvps, eventId }: SeatingChartDashboardProps) {
  const [tables, setTables] = useState<SeatingTable[]>([])
  const [guestTableMap, setGuestTableMap] = useState<GuestTableMap>({})

  // Drag state — using a ref so event handlers are always fresh
  const draggingGuestRef = useRef<RSVP | null>(null)
  const [draggingGuestId, setDraggingGuestId] = useState<string | null>(null)
  const [dragOverTableId, setDragOverTableId] = useState<string | null>(null)
  const [dragOverUnassigned, setDragOverUnassigned] = useState(false)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newTableName, setNewTableName] = useState("")
  const [newTableCategory, setNewTableCategory] = useState("")
  const [newTableCapacity, setNewTableCapacity] = useState("8")
  const [deleteTableId, setDeleteTableId] = useState<string | null>(null)

  const supabase = createClient()

  // Only attending guests
  const attendingRsvps = rsvps.filter(r => r.attendance_status === "attending")

  // Derived lists — these are always fresh (no stale closure)
  const unassignedGuests = attendingRsvps.filter(g => !guestTableMap[g.id])
  const getTableGuests = (tableId: string) => attendingRsvps.filter(g => guestTableMap[g.id] === tableId)

  // Stats
  const totalPeople = attendingRsvps.reduce((s, g) => s + (g.number_of_guests || 1), 0)
  const seatedPeople = attendingRsvps
    .filter(g => !!guestTableMap[g.id])
    .reduce((s, g) => s + (g.number_of_guests || 1), 0)
  const unseatedPeople = totalPeople - seatedPeople

  // Load tables
  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase
        .from("seating_tables")
        .select("*")
        .eq("event_id", eventId)
        .order("created_at", { ascending: true })
      if (error) toast.error("Failed to load tables")
      else setTables((data ?? []) as SeatingTable[])
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId])

  // ── Drag handlers ──────────────────────────────────────────────────────────
  const handleGuestDragStart = (e: React.DragEvent, guest: RSVP) => {
    draggingGuestRef.current = guest
    setDraggingGuestId(guest.id)
    e.dataTransfer.effectAllowed = "move"
    e.dataTransfer.setData("guestId", guest.id)
  }

  const handleDragEnd = () => {
    draggingGuestRef.current = null
    setDraggingGuestId(null)
    setDragOverTableId(null)
    setDragOverUnassigned(false)
  }

  // Drop onto a table
  const handleTableDrop = (e: React.DragEvent, table: SeatingTable) => {
    e.preventDefault()
    setDragOverTableId(null)

    const guest = draggingGuestRef.current
    if (!guest) return

    const currentTableId = guestTableMap[guest.id] ?? null
    if (currentTableId === table.id) return

    const currentCount = attendingRsvps
      .filter(g => guestTableMap[g.id] === table.id && g.id !== guest.id)
      .reduce((s, g) => s + (g.number_of_guests || 1), 0)
    const guestCount = guest.number_of_guests || 1

    if (currentCount + guestCount > table.capacity) {
      toast.error(`"${table.name}" is full! (${currentCount}/${table.capacity})`)
      return
    }

    setGuestTableMap(prev => ({ ...prev, [guest.id]: table.id }))
  }

  // Drop onto unassigned zone
  const handleUnassignedDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOverUnassigned(false)
    const guest = draggingGuestRef.current
    if (!guest) return
    if (!guestTableMap[guest.id]) return // already unseated
    setGuestTableMap(prev => {
      const next = { ...prev }
      delete next[guest.id]
      return next
    })
  }

  const handleRemoveGuest = (guestId: string) => {
    const guest = attendingRsvps.find(g => g.id === guestId)
    if (!guest) return
    setGuestTableMap(prev => {
      const next = { ...prev }
      delete next[guestId]
      return next
    })

  }

  // ── Table CRUD (local only) ───────────────────────────────────────────────
  const submitNewTable = () => {
    const name = newTableName.trim()
    if (!name) { toast.error("Table name is required"); return }
    const capacity = parseInt(newTableCapacity, 10)
    if (isNaN(capacity) || capacity <= 0) { toast.error("Invalid capacity"); return }
    const now = new Date().toISOString()
    const newTable: SeatingTable = {
      id: crypto.randomUUID(),
      event_id: eventId,
      name,
      capacity,
      ...(newTableCategory.trim() ? { category: newTableCategory.trim() } : {}),
      created_at: now,
      updated_at: now,
    }
    setTables(prev => [...prev, newTable])
    setIsModalOpen(false)
    setNewTableName("")
    setNewTableCategory("")
    setNewTableCapacity("8")
  }

  const submitDeleteTable = () => {
    if (!deleteTableId) return
    setGuestTableMap(prev => {
      const next = { ...prev }
      Object.entries(next).forEach(([gid, tid]) => { if (tid === deleteTableId) delete next[gid] })
      return next
    })
    setTables(prev => prev.filter(t => t.id !== deleteTableId))
    setDeleteTableId(null)
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div
      className="flex flex-col rounded-xl border bg-background shadow-sm"
      style={{ height: "calc(100dvh - 200px)", minHeight: 540 }}
      onDragEnd={handleDragEnd}
    >
      {/* Top bar */}
      <div className="flex-shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-b">
        <div>
          <h2 className="text-base font-semibold">Seating Chart</h2>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{seatedPeople}</span>/{totalPeople} seated
            </span>
            {unseatedPeople > 0 ? (
              <span className="text-xs font-medium text-amber-600 bg-amber-50 dark:bg-amber-950/30 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                {unseatedPeople} unseated
              </span>
            ) : totalPeople > 0 ? (
              <span className="text-xs font-medium text-green-600 bg-green-50 dark:bg-green-950/30 px-2 py-0.5 rounded-full border border-green-200 dark:border-green-800 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> All seated
              </span>
            ) : null}
          </div>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="gap-1.5 h-9 px-3 text-sm shrink-0">
          <Plus className="h-4 w-4" /> Add Table
        </Button>
      </div>

      {/* Body */}
      <div className="flex flex-1 min-h-0">
        {/* Unseated sidebar */}
        <div className="hidden sm:flex w-64 lg:w-72 flex-col border-r bg-muted/10 flex-shrink-0 min-h-0">
          <div className="flex-shrink-0 px-3 py-2.5 border-b bg-muted/30 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Unseated</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">{unseatedPeople} people</span>
              <span className="bg-muted text-xs px-2 py-0.5 rounded-full text-muted-foreground">
                {unassignedGuests.length}
              </span>
            </div>
          </div>

          {/* Unassigned drop zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOverUnassigned(true) }}
            onDragLeave={() => setDragOverUnassigned(false)}
            onDrop={handleUnassignedDrop}
            className={`flex-1 overflow-y-auto transition-colors duration-100 ${dragOverUnassigned ? "bg-primary/5" : ""}`}
          >
            <div className="p-2 space-y-1.5">
              {unassignedGuests.map(guest => (
                <GuestCard
                  key={guest.id}
                  guest={guest}
                  onDragStart={(e) => handleGuestDragStart(e, guest)}
                  isDragging={draggingGuestId === guest.id}
                />
              ))}
              {unassignedGuests.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 px-4 text-center gap-2">
                  <UserCheck className="h-8 w-8 text-primary/30" />
                  <p className="text-sm text-muted-foreground italic">All guests seated!</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tables grid */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {tables.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center border-2 border-dashed rounded-xl text-muted-foreground p-8 gap-4">
              <Users className="h-10 w-10 opacity-20" />
              <div>
                <p className="font-medium">No tables yet</p>
                <p className="text-sm mt-1">Create tables to start organising your seating plan</p>
              </div>
              <Button onClick={() => setIsModalOpen(true)} variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-1.5" /> Create first table
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {tables.map(table => (
                  <TableCard
                    key={table.id}
                    table={table}
                    guests={getTableGuests(table.id)}
                    onRemoveGuest={handleRemoveGuest}
                    onDelete={(id) => setDeleteTableId(id)}
                    onGuestDragStart={handleGuestDragStart}
                    onDrop={(e) => handleTableDrop(e, table)}
                    dragOverTableId={dragOverTableId}
                    onDragEnter={() => setDragOverTableId(table.id)}
                    onDragLeave={() => setDragOverTableId(prev => prev === table.id ? null : prev)}
                  />
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Add Table Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full sm:w-[400px] rounded-xl bg-background p-6 shadow-xl border">
            <h3 className="mb-4 text-lg font-semibold">Create New Table</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="tname">Table Name *</Label>
                <Input
                  id="tname"
                  value={newTableName}
                  onChange={(e) => setNewTableName(e.target.value)}
                  placeholder="e.g. Family Table, Table 1"
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && submitNewTable()}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tcat">Category <span className="text-muted-foreground text-xs">(optional)</span></Label>
                <Input
                  id="tcat"
                  value={newTableCategory}
                  onChange={(e) => setNewTableCategory(e.target.value)}
                  placeholder="e.g. Bride's Family, Friends"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tcap">Seats *</Label>
                <Input
                  id="tcap"
                  type="number"
                  min="1"
                  max="100"
                  value={newTableCapacity}
                  onChange={(e) => setNewTableCapacity(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submitNewTable()}
                />
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse sm:flex-row justify-end gap-2">
              <Button variant="outline" onClick={() => {
                setIsModalOpen(false)
                setNewTableName(""); setNewTableCategory(""); setNewTableCapacity("8")
              }}>Cancel</Button>
              <Button onClick={submitNewTable}>Create Table</Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTableId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full sm:w-[400px] rounded-xl bg-background p-6 shadow-xl border">
            <h3 className="mb-2 text-lg font-semibold text-destructive">Delete Table?</h3>
            <p className="text-sm text-muted-foreground mb-2">
              Delete <strong className="text-foreground">{tables.find(t => t.id === deleteTableId)?.name}</strong>?
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              {getTableGuests(deleteTableId).length > 0
                ? `${getTableGuests(deleteTableId).length} guest(s) will return to unseated.`
                : "This table is empty."}
            </p>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteTableId(null)}>Cancel</Button>
              <Button variant="destructive" onClick={submitDeleteTable}>Delete</Button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

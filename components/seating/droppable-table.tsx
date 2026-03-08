"use client"

import { useDroppable } from "@dnd-kit/core"
import { SeatingTable, RSVP } from "@/lib/types"
import { DraggableGuest } from "./draggable-guest"
import { Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface DroppableTableProps {
  table: SeatingTable
  guests: RSVP[]
  onDelete: (id: string) => void
  onRemoveGuest: (guestId: string) => void
}

export function DroppableTable({ table, guests, onDelete, onRemoveGuest }: DroppableTableProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: table.id,
    data: { type: "Table", table },
  })

  const seatedCount = guests.reduce((total, g) => total + (g.number_of_guests || 1), 0)
  const isFull = seatedCount >= table.capacity
  const pct = table.capacity > 0 ? Math.min(seatedCount / table.capacity, 1) : 0

  const canDrop = isOver && !isFull
  const cantDrop = isOver && isFull

  let ringClass = ""
  if (canDrop) ringClass = "ring-2 ring-primary shadow-lg shadow-primary/20"
  else if (cantDrop) ringClass = "ring-2 ring-destructive shadow-lg shadow-destructive/20"

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col border-2 rounded-2xl bg-card shadow-sm transition-all duration-150 overflow-hidden
        ${cantDrop ? "border-destructive bg-destructive/5" : canDrop ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/30 hover:shadow-md"}
        ${isOver ? "scale-[1.03]" : ""}
        ${ringClass}
      `}
    >
      {/* Header */}
      <div className="px-3 pt-3 pb-2 border-b bg-muted/20">
        {table.category && (
          <span className="text-[10px] uppercase font-bold tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-full inline-block mb-1.5">
            {table.category}
          </span>
        )}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <h3 className="font-semibold text-sm truncate">{table.name}</h3>
          <div className="flex items-center gap-1 shrink-0">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap tabular-nums
              ${isFull ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}>
              {seatedCount}/{table.capacity}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              onClick={() => onDelete(table.id)}
              title="Delete table"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Capacity bar */}
        <div className="mt-2 h-1 rounded-full bg-muted overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${isFull ? "bg-destructive" : "bg-primary"}`}
            style={{ width: `${pct * 100}%` }}
          />
        </div>
      </div>

      {/* Drop zone */}
      <div className="p-2 min-h-[120px] flex flex-col gap-1.5 relative">
        {guests.length === 0 && !isOver && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground italic pointer-events-none select-none">
            Drop guests here
          </div>
        )}
        {isOver && guests.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
            <div className="border-2 border-dashed border-primary/50 rounded-lg w-[calc(100%-16px)] h-[calc(100%-16px)] flex items-center justify-center">
              <span className="text-xs text-primary font-medium">Release to seat here</span>
            </div>
          </div>
        )}
        {guests.map((guest) => (
          <div key={guest.id} className="flex items-start gap-1 group/item">
            <div className="flex-1 min-w-0">
              <DraggableGuest guest={guest} />
            </div>
            <button
              onClick={() => onRemoveGuest(guest.id)}
              className="flex-shrink-0 mt-1 opacity-0 group-hover/item:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
              title={`Remove ${guest.guest_name} from table`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

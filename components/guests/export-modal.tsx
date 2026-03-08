"use client"

import React, { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Download, FileText, TableIcon, Printer, Check, FileDown } from "lucide-react"
import * as XLSX from "xlsx"
import { pdf, Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer"

// ─── Types ────────────────────────────────────────────────────────────────────

type GuestRow = {
  id: string
  party_id: string
  is_primary: boolean
  is_vip: boolean
  full_name: string
  relation: string | null
  rsvp_status: "Attending" | "Pending" | "Declined"
  meal_choice: string | null
  dietary_tags: string[] | null
  hotel: string | null
  shuttle: string | null
  phone: string | null
  email: string | null
  notes: string | null
  side: "bride" | "groom" | "mutual" | null
  is_child: boolean
  age_group: "infant" | "child" | null
  rsvp_at: string | null
  party_label?: string | null
  party_name?: string | null
  table_id?: string | null
}

type TableRow = {
  id: string
  table_name: string
}

type PartyPacket = {
  partyId: string
  label: string
  leadName: string
  members: GuestRow[]
  size: number
  tableLabel: string
  contactLines: string[]
  flags: string[]
  note: string | null
}

type PageChunk<T> = {
  items: T[]
  startIndex: number
}

interface ExportModalProps {
  open: boolean
  onClose: () => void
  mode: "pdf" | "excel"
  guests: GuestRow[]
  tables?: TableRow[]
  eventTitle: string
  eventDate?: string
  eventLocation?: string
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function statusLabel(s: string) {
  if (s === "Attending") return "Attending"
  if (s === "Declined")  return "Declined"
  return "Pending"
}

function formatDate(iso: string | null | undefined) {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("en-GB")
}

function groupByParty(list: GuestRow[]): GuestRow[][] {
  const map = new Map<string, GuestRow[]>()
  for (const guest of list) {
    const key = guest.party_id ?? guest.id
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(guest)
  }
  return Array.from(map.values()).map((party) =>
    [...party].sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
  )
}

function uniqueStrings(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.map((value) => value?.trim()).filter(Boolean) as string[]))
}

function truncateText(value: string, maxLength = 80) {
  if (value.length <= maxLength) return value
  return `${value.slice(0, maxLength - 3).trimEnd()}...`
}

function formatGeneratedAt(date: Date) {
  return date.toLocaleString("tr-TR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function getPartyPrimary(party: GuestRow[]) {
  return party.find((guest) => guest.is_primary) ?? party[0]
}

function getPartyLabel(primary: GuestRow) {
  return primary.party_label?.trim() || primary.party_name?.trim() || primary.full_name
}

function getPartyContactLines(primary: GuestRow) {
  const lines: string[] = []
  if (primary.phone?.trim()) lines.push(primary.phone.trim())
  if (primary.email?.trim()) lines.push(primary.email.trim())
  return lines.length > 0 ? lines.slice(0, 2) : ["Host lookup required"]
}

function getPartyTableLabel(party: GuestRow[], tableNameById: Map<string, string>) {
  const tableNames = uniqueStrings(
    party.map((guest) => (guest.table_id ? tableNameById.get(guest.table_id) : null))
  )
  if (tableNames.length === 0) return "Unassigned"
  return tableNames.join(" / ")
}

function getPartyFlags(party: GuestRow[], tableLabel: string) {
  const flags: string[] = []
  const childCount = party.filter((guest) => guest.is_child || guest.age_group !== null).length
  if (party.some((guest) => guest.is_vip)) flags.push("VIP")
  if (childCount > 0) flags.push(`${childCount} child${childCount === 1 ? "" : "ren"}`)
  if (tableLabel === "Unassigned") flags.push("Escort needed")
  return flags
}

function getPartyNote(party: GuestRow[]) {
  const notes = uniqueStrings(party.map((guest) => guest.notes))
  if (notes.length === 0) return null
  if (notes.length === 1) return truncateText(notes[0], 72)
  return truncateText(`${notes[0]} (+${notes.length - 1} more note${notes.length > 2 ? "s" : ""})`, 72)
}

function buildPartyPackets(list: GuestRow[], tables: TableRow[]) {
  const tableNameById = new Map(tables.map((table) => [table.id, table.table_name]))
  return groupByParty(list).map((party) => {
    const primary = getPartyPrimary(party)
    const tableLabel = getPartyTableLabel(party, tableNameById)
    return {
      partyId: primary.party_id ?? primary.id,
      label: getPartyLabel(primary),
      leadName: primary.full_name,
      members: party,
      size: party.length,
      tableLabel,
      contactLines: getPartyContactLines(primary),
      flags: getPartyFlags(party, tableLabel),
      note: getPartyNote(party),
    }
  })
}

function estimateDoorUnits(party: PartyPacket) {
  let units = 1
  if (party.members.length >= 3) units += 1
  if (party.members.length >= 5) units += 1
  if (party.note) units += 1
  return units
}

function estimateExceptionUnits(party: PartyPacket) {
  let units = 1
  if (party.members.length >= 4) units += 1
  if (party.note) units += 1
  return units
}

function paginateByUnits<T>(items: T[], maxUnits: number, getUnits: (item: T) => number): PageChunk<T>[] {
  if (items.length === 0) return []

  const pages: PageChunk<T>[] = []
  let currentItems: T[] = []
  let currentUnits = 0
  let pageStartIndex = 0
  let runningIndex = 0

  for (const item of items) {
    const itemUnits = Math.max(1, getUnits(item))
    if (currentItems.length > 0 && currentUnits + itemUnits > maxUnits) {
      pages.push({ items: currentItems, startIndex: pageStartIndex })
      pageStartIndex = runningIndex
      currentItems = [item]
      currentUnits = itemUnits
    } else {
      currentItems.push(item)
      currentUnits += itemUnits
    }
    runningIndex += 1
  }

  if (currentItems.length > 0) {
    pages.push({ items: currentItems, startIndex: pageStartIndex })
  }

  return pages
}

function buildPdfCheckLines(count: number, perLine = 4) {
  const lines: string[] = []
  for (let index = 0; index < count; index += perLine) {
    lines.push(Array.from({ length: Math.min(perLine, count - index) }, () => "□").join(" "))
  }
  return lines.length > 0 ? lines : ["□"]
}

function buildDoorModel(guests: GuestRow[], tables: TableRow[]) {
  const attendingGuests = guests.filter((guest) => guest.rsvp_status === "Attending")
  const pendingGuests = guests.filter((guest) => guest.rsvp_status === "Pending")
  const declinedGuests = guests.filter((guest) => guest.rsvp_status === "Declined")

  const doorParties = buildPartyPackets(attendingGuests, tables)
  const exceptionParties = buildPartyPackets(pendingGuests, tables)

  return {
    doorParties,
    exceptionParties,
    doorPages: paginateByUnits(doorParties, 12, estimateDoorUnits),
    exceptionPages: paginateByUnits(exceptionParties, 16, estimateExceptionUnits),
    summary: {
      attendingGuests: attendingGuests.length,
      attendingParties: doorParties.length,
      pendingParties: exceptionParties.length,
      declinedGuests: declinedGuests.length,
      vipParties: doorParties.filter((party) => party.flags.includes("VIP")).length,
      assignedParties: doorParties.filter((party) => party.tableLabel !== "Unassigned").length,
    },
  }
}

function HtmlCheckboxStack({ count }: { count: number }) {
  const lines = buildPdfCheckLines(count)
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "center" }}>
      {lines.map((line, index) => (
        <div key={`boxes-${index}`} style={{ display: "flex", gap: "4px", flexWrap: "wrap", justifyContent: "center" }}>
          {line.split(" ").map((_, boxIndex) => (
            <span
              key={`box-${index}-${boxIndex}`}
              style={{
                display: "inline-block",
                width: "16px",
                height: "16px",
                border: "1.5px solid #6b7280",
                borderRadius: "3px",
              }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

function PartyMembersHtml({ party }: { party: PartyPacket }) {
  const showMemberList = party.label !== party.leadName || party.size > 1
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
      <div style={{ fontSize: "12px", fontWeight: "800", color: "#111827" }}>{party.label}</div>
      {party.label !== party.leadName && (
        <div style={{ fontSize: "10px", color: "#6b7280" }}>Lead: {party.leadName}</div>
      )}
      {showMemberList && (
        <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
          {party.members.map((member) => {
            const tags = [
              member.is_primary ? "Lead" : "Guest",
              member.is_vip ? "VIP" : null,
              member.is_child || member.age_group ? "Child" : null,
            ].filter(Boolean)
            return (
              <div key={member.id} style={{ display: "flex", gap: "6px", alignItems: "baseline", color: "#374151" }}>
                <span style={{ color: "#9ca3af" }}>•</span>
                <span style={{ fontSize: "10px", fontWeight: member.is_primary ? "700" : "500" }}>{member.full_name}</span>
                {tags.length > 0 && (
                  <span style={{ fontSize: "9px", color: "#6b7280" }}>{tags.join(" · ")}</span>
                )}
              </div>
            )
          })}
        </div>
      )}
      {party.note && (
        <div style={{ fontSize: "10px", color: "#92400e", fontWeight: "600" }}>
          Attention: {party.note}
        </div>
      )}
    </div>
  )
}

function DoorPageHtml({
  page,
  pageNumber,
  totalPages,
  eventTitle,
  eventDate,
  eventLocation,
  generatedAtLabel,
  summary,
}: {
  page: PageChunk<PartyPacket>
  pageNumber: number
  totalPages: number
  eventTitle: string
  eventDate?: string
  eventLocation?: string
  generatedAtLabel: string
  summary: ReturnType<typeof buildDoorModel>["summary"]
}) {
  return (
    <section
      className="print-page"
      style={{
        width: "210mm",
        minHeight: "297mm",
        margin: "0 auto 18px auto",
        padding: "14mm 12mm",
        background: "#ffffff",
        boxShadow: "0 12px 28px rgba(15, 23, 42, 0.08)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ borderBottom: "2px solid #111827", paddingBottom: "12px", marginBottom: "14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", alignItems: "flex-start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px", flex: 1 }}>
            <h1 style={{ fontSize: "20px", fontWeight: "800", margin: 0, color: "#111827" }}>{eventTitle}</h1>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", fontSize: "11px", color: "#4b5563" }}>
              {eventDate && <span>Date: {eventDate}</span>}
              {eventLocation && <span>Venue: {eventLocation}</span>}
              <span>Generated: {generatedAtLabel}</span>
            </div>
          </div>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#6b7280", whiteSpace: "nowrap" }}>
            Door List
          </div>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}>
          {[
            { label: "Attending Guests", value: summary.attendingGuests, bg: "#dcfce7", color: "#166534" },
            { label: "Attending Parties", value: summary.attendingParties, bg: "#e0f2fe", color: "#075985" },
            { label: "Pending Parties", value: summary.pendingParties, bg: "#fef3c7", color: "#92400e" },
            { label: "Assigned Tables", value: summary.assignedParties, bg: "#f3f4f6", color: "#374151" },
          ].map((item) => (
            <span
              key={item.label}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                borderRadius: "999px",
                padding: "4px 10px",
                background: item.bg,
                color: item.color,
                fontSize: "10px",
                fontWeight: "800",
              }}
            >
              {item.label}: {item.value}
            </span>
          ))}
        </div>
        <div
          style={{
            marginTop: "10px",
            padding: "8px 10px",
            border: "1px solid #d1d5db",
            borderRadius: "8px",
            background: "#f9fafb",
            fontSize: "10px",
            color: "#374151",
          }}
        >
          Admit only parties listed on these pages. Pending parties move to the exception sheet and require host approval before entry.
        </div>
      </div>

      <div style={{ fontSize: "12px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "0.08em", color: "#111827", marginBottom: "8px" }}>
        Attending parties
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10px" }}>
        <thead style={{ display: "table-header-group" }}>
          <tr style={{ background: "#f3f4f6" }}>
            <th style={{ width: "6%", textAlign: "left", padding: "7px 8px", borderBottom: "1.5px solid #d1d5db", fontWeight: "800" }}>#</th>
            <th style={{ width: "40%", textAlign: "left", padding: "7px 8px", borderBottom: "1.5px solid #d1d5db", fontWeight: "800" }}>Party / Guests</th>
            <th style={{ width: "7%", textAlign: "left", padding: "7px 8px", borderBottom: "1.5px solid #d1d5db", fontWeight: "800" }}>Size</th>
            <th style={{ width: "13%", textAlign: "left", padding: "7px 8px", borderBottom: "1.5px solid #d1d5db", fontWeight: "800" }}>Table</th>
            <th style={{ width: "16%", textAlign: "left", padding: "7px 8px", borderBottom: "1.5px solid #d1d5db", fontWeight: "800" }}>Contact</th>
            <th style={{ width: "10%", textAlign: "left", padding: "7px 8px", borderBottom: "1.5px solid #d1d5db", fontWeight: "800" }}>Flags</th>
            <th style={{ width: "8%", textAlign: "center", padding: "7px 8px", borderBottom: "1.5px solid #d1d5db", fontWeight: "800" }}>Arrived</th>
          </tr>
        </thead>
        <tbody>
          {page.items.map((party, index) => (
            <tr key={party.partyId} style={{ background: index % 2 === 0 ? "#ffffff" : "#fafafa" }}>
              <td style={{ padding: "8px", borderBottom: "1px solid #e5e7eb", color: "#6b7280", fontWeight: "700", verticalAlign: "top" }}>
                {page.startIndex + index + 1}
              </td>
              <td style={{ padding: "8px", borderBottom: "1px solid #e5e7eb", verticalAlign: "top" }}>
                <PartyMembersHtml party={party} />
              </td>
              <td style={{ padding: "8px", borderBottom: "1px solid #e5e7eb", verticalAlign: "top", fontWeight: "700", color: "#111827" }}>
                {party.size}
              </td>
              <td style={{ padding: "8px", borderBottom: "1px solid #e5e7eb", verticalAlign: "top", color: party.tableLabel === "Unassigned" ? "#92400e" : "#374151", fontWeight: party.tableLabel === "Unassigned" ? "700" : "600" }}>
                {party.tableLabel}
              </td>
              <td style={{ padding: "8px", borderBottom: "1px solid #e5e7eb", verticalAlign: "top", color: "#374151" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  {party.contactLines.map((line, contactIndex) => (
                    <span key={`${party.partyId}-contact-${contactIndex}`} style={{ fontSize: "10px" }}>{line}</span>
                  ))}
                </div>
              </td>
              <td style={{ padding: "8px", borderBottom: "1px solid #e5e7eb", verticalAlign: "top", color: "#374151" }}>
                {party.flags.length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    {party.flags.map((flag) => (
                      <span key={`${party.partyId}-${flag}`} style={{ fontSize: "10px", fontWeight: "700" }}>{flag}</span>
                    ))}
                  </div>
                ) : (
                  <span style={{ color: "#9ca3af" }}>Standard</span>
                )}
              </td>
              <td style={{ padding: "8px", borderBottom: "1px solid #e5e7eb", verticalAlign: "top" }}>
                <HtmlCheckboxStack count={party.size} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: "auto", paddingTop: "10px", display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#6b7280" }}>
        <span>Primary check-in sheet</span>
        <span>Page {pageNumber} / {totalPages}</span>
      </div>
    </section>
  )
}

function ExceptionPageHtml({
  page,
  pageNumber,
  totalPages,
  eventTitle,
  eventDate,
  eventLocation,
  generatedAtLabel,
}: {
  page: PageChunk<PartyPacket>
  pageNumber: number
  totalPages: number
  eventTitle: string
  eventDate?: string
  eventLocation?: string
  generatedAtLabel: string
}) {
  return (
    <section
      className="print-page"
      style={{
        width: "210mm",
        minHeight: "297mm",
        margin: "0 auto 18px auto",
        padding: "14mm 12mm",
        background: "#ffffff",
        boxShadow: "0 12px 28px rgba(15, 23, 42, 0.08)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ borderBottom: "2px solid #92400e", paddingBottom: "12px", marginBottom: "14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", alignItems: "flex-start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px", flex: 1 }}>
            <h1 style={{ fontSize: "20px", fontWeight: "800", margin: 0, color: "#111827" }}>{eventTitle}</h1>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", fontSize: "11px", color: "#4b5563" }}>
              {eventDate && <span>Date: {eventDate}</span>}
              {eventLocation && <span>Venue: {eventLocation}</span>}
              <span>Generated: {generatedAtLabel}</span>
            </div>
          </div>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#92400e", whiteSpace: "nowrap" }}>
            Exception Sheet
          </div>
        </div>
        <div
          style={{
            marginTop: "10px",
            padding: "8px 10px",
            border: "1px solid #fcd34d",
            borderRadius: "8px",
            background: "#fffbeb",
            fontSize: "10px",
            color: "#78350f",
            fontWeight: "700",
          }}
        >
          These parties are not confirmed. Pause check-in and confirm with the host or planner before admitting anyone from this list.
        </div>
      </div>

      <div style={{ fontSize: "12px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "0.08em", color: "#92400e", marginBottom: "8px" }}>
        Pending / review required
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10px" }}>
        <thead style={{ display: "table-header-group" }}>
          <tr style={{ background: "#fffbeb" }}>
            <th style={{ width: "6%", textAlign: "left", padding: "7px 8px", borderBottom: "1.5px solid #fcd34d", fontWeight: "800" }}>#</th>
            <th style={{ width: "42%", textAlign: "left", padding: "7px 8px", borderBottom: "1.5px solid #fcd34d", fontWeight: "800" }}>Party / Lead</th>
            <th style={{ width: "8%", textAlign: "left", padding: "7px 8px", borderBottom: "1.5px solid #fcd34d", fontWeight: "800" }}>Size</th>
            <th style={{ width: "18%", textAlign: "left", padding: "7px 8px", borderBottom: "1.5px solid #fcd34d", fontWeight: "800" }}>Contact</th>
            <th style={{ width: "26%", textAlign: "left", padding: "7px 8px", borderBottom: "1.5px solid #fcd34d", fontWeight: "800" }}>Review before entry</th>
          </tr>
        </thead>
        <tbody>
          {page.items.map((party, index) => {
            const reviewText = party.note
              ? `Pending RSVP. ${party.note}`
              : "Pending RSVP. Confirm with the host before entry."
            return (
              <tr key={party.partyId} style={{ background: index % 2 === 0 ? "#ffffff" : "#fffbeb" }}>
                <td style={{ padding: "8px", borderBottom: "1px solid #fde68a", color: "#6b7280", fontWeight: "700", verticalAlign: "top" }}>
                  {page.startIndex + index + 1}
                </td>
                <td style={{ padding: "8px", borderBottom: "1px solid #fde68a", verticalAlign: "top" }}>
                  <PartyMembersHtml party={party} />
                </td>
                <td style={{ padding: "8px", borderBottom: "1px solid #fde68a", verticalAlign: "top", fontWeight: "700", color: "#111827" }}>
                  {party.size}
                </td>
                <td style={{ padding: "8px", borderBottom: "1px solid #fde68a", verticalAlign: "top", color: "#374151" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    {party.contactLines.map((line, contactIndex) => (
                      <span key={`${party.partyId}-pending-contact-${contactIndex}`}>{line}</span>
                    ))}
                  </div>
                </td>
                <td style={{ padding: "8px", borderBottom: "1px solid #fde68a", verticalAlign: "top", color: "#78350f", fontWeight: "700" }}>
                  {reviewText}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <div style={{ marginTop: "auto", paddingTop: "10px", display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#6b7280" }}>
        <span>Exception workflow</span>
        <span>Page {pageNumber} / {totalPages}</span>
      </div>
    </section>
  )
}

function PrintPreview({
  guests,
  tables,
  eventTitle,
  eventDate,
  eventLocation,
  generatedAt,
}: {
  guests: GuestRow[]
  tables: TableRow[]
  eventTitle: string
  eventDate?: string
  eventLocation?: string
  generatedAt: Date
}) {
  const model = buildDoorModel(guests, tables)
  const generatedAtLabel = formatGeneratedAt(generatedAt)
  const doorPages = model.doorPages.length > 0 ? model.doorPages : [{ items: [], startIndex: 0 }]
  const totalPages = doorPages.length + model.exceptionPages.length

  return (
    <div id="guest-print-area" className="bg-[#f3f4f6] text-black font-sans text-sm" style={{ width: "100%", padding: "0" }}>
      {doorPages.map((page, index) => (
        <DoorPageHtml
          key={`door-page-${index}`}
          page={page}
          pageNumber={index + 1}
          totalPages={totalPages}
          eventTitle={eventTitle}
          eventDate={eventDate}
          eventLocation={eventLocation}
          generatedAtLabel={generatedAtLabel}
          summary={model.summary}
        />
      ))}
      {model.exceptionPages.map((page, index) => (
        <ExceptionPageHtml
          key={`exception-page-${index}`}
          page={page}
          pageNumber={doorPages.length + index + 1}
          totalPages={totalPages}
          eventTitle={eventTitle}
          eventDate={eventDate}
          eventLocation={eventLocation}
          generatedAtLabel={generatedAtLabel}
        />
      ))}
    </div>
  )
}

// ─── Excel Preview ────────────────────────────────────────────────────────────

function ExcelPreview({ guests, eventTitle }: { guests: GuestRow[]; eventTitle: string }) {
  const attending = guests.filter(g => g.rsvp_status === "Attending")
  const pending   = guests.filter(g => g.rsvp_status === "Pending")
  const declined  = guests.filter(g => g.rsvp_status === "Declined")

  const cols = ["Full Name", "Status", "Meal", "Dietary", "Hotel", "Shuttle", "Phone", "Email", "Notes", "VIP", "RSVP Date"]

  const rows = guests.map(g => [
    g.full_name,
    statusLabel(g.rsvp_status),
    g.meal_choice ?? "",
    (g.dietary_tags ?? []).join("; "),
    g.hotel ?? "",
    g.shuttle ?? "",
    g.phone ?? "",
    g.email ?? "",
    g.notes ?? "",
    g.is_vip ? "Yes" : "No",
    formatDate(g.rsvp_at),
  ])

  return (
    <div className="flex flex-col gap-4">
      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Total", value: guests.length, color: "bg-muted" },
          { label: "Attending", value: attending.length, color: "bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20" },
          { label: "Pending", value: pending.length, color: "bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20" },
          { label: "Declined", value: declined.length, color: "bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20" },
        ].map(s => (
          <div key={s.label} className={`rounded-lg p-3 flex flex-col ${s.color}`}>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{s.label}</span>
            <span className="text-2xl font-bold mt-1">{s.value}</span>
          </div>
        ))}
      </div>

      {/* Columns */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60 mb-2">Columns ({cols.length})</p>
        <div className="flex flex-wrap gap-1.5">
          {cols.map(c => (
            <span key={c} className="px-2.5 py-1 rounded-md bg-muted text-xs font-medium text-muted-foreground">{c}</span>
          ))}
        </div>
      </div>

      {/* Preview table */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60 mb-2">
          Preview — First {Math.min(rows.length, 8)} rows
        </p>
        <div className="rounded-lg border border-border overflow-auto max-h-64 text-xs">
          <table className="w-full border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-muted/60 border-b border-border">
                {cols.slice(0, 7).map(c => (
                  <th key={c} className="text-left px-3 py-2 font-semibold text-muted-foreground/70 text-[10px] uppercase tracking-wide whitespace-nowrap">{c}</th>
                ))}
                <th className="text-left px-3 py-2 font-semibold text-muted-foreground/70 text-[10px] uppercase tracking-wide">…</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 8).map((row, i) => (
                <tr key={i} className={`border-b border-border/50 ${i % 2 === 0 ? "" : "bg-muted/20"}`}>
                  {row.slice(0, 7).map((cell, j) => (
                    <td key={j} className="px-3 py-2 text-foreground/80 whitespace-nowrap max-w-[160px] truncate">{cell || <span className="text-muted-foreground/30">—</span>}</td>
                  ))}
                  <td className="px-3 py-2 text-muted-foreground/30 text-xs">+{cols.length - 7}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length > 8 && (
          <p className="text-[10px] text-muted-foreground/40 mt-1.5">
            +{rows.length - 8} more rows ({rows.length} total)
          </p>
        )}
      </div>
    </div>
  )
}

// ─── react-pdf styles ─────────────────────────────────────────────────────────

const pdfStyles = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 30, paddingHorizontal: 32, fontFamily: "Helvetica", fontSize: 9, color: "#111827" },
  header: { borderBottomWidth: 2, borderBottomColor: "#111827", paddingBottom: 10, marginBottom: 12 },
  headerException: { borderBottomWidth: 2, borderBottomColor: "#92400e", paddingBottom: 10, marginBottom: 12 },
  headerTop: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  titleBlock: { flexGrow: 1 },
  title: { fontSize: 18, fontFamily: "Helvetica-Bold" },
  metaRow: { flexDirection: "row", gap: 10, flexWrap: "wrap", marginTop: 4 },
  metaText: { fontSize: 9, color: "#4b5563" },
  headerLabel: { fontSize: 10, fontFamily: "Helvetica-Bold", color: "#6b7280" },
  headerLabelWarn: { fontSize: 10, fontFamily: "Helvetica-Bold", color: "#92400e" },
  badgeRow: { flexDirection: "row", gap: 6, flexWrap: "wrap", marginTop: 8 },
  badge: { borderRadius: 99, paddingVertical: 4, paddingHorizontal: 8 },
  badgeText: { fontSize: 8, fontFamily: "Helvetica-Bold" },
  noteBox: { marginTop: 8, paddingVertical: 6, paddingHorizontal: 8, borderWidth: 1, borderColor: "#d1d5db", borderRadius: 6, backgroundColor: "#f9fafb" },
  noteWarnBox: { marginTop: 8, paddingVertical: 6, paddingHorizontal: 8, borderWidth: 1, borderColor: "#fcd34d", borderRadius: 6, backgroundColor: "#fffbeb" },
  noteText: { fontSize: 8, color: "#374151" },
  noteWarnText: { fontSize: 8, color: "#78350f", fontFamily: "Helvetica-Bold" },
  sectionTitle: { fontSize: 10, fontFamily: "Helvetica-Bold", textTransform: "uppercase", letterSpacing: 0.8, color: "#111827", marginBottom: 6 },
  sectionTitleWarn: { fontSize: 10, fontFamily: "Helvetica-Bold", textTransform: "uppercase", letterSpacing: 0.8, color: "#92400e", marginBottom: 6 },
  tableHeader: { flexDirection: "row", backgroundColor: "#f3f4f6", borderBottomWidth: 1.5, borderBottomColor: "#d1d5db" },
  tableHeaderWarn: { flexDirection: "row", backgroundColor: "#fffbeb", borderBottomWidth: 1.5, borderBottomColor: "#fcd34d" },
  headerCell: { fontSize: 8, fontFamily: "Helvetica-Bold", padding: 6 },
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e5e7eb", backgroundColor: "#ffffff" },
  rowAlt: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e5e7eb", backgroundColor: "#fafafa" },
  rowWarn: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#fde68a", backgroundColor: "#ffffff" },
  rowWarnAlt: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#fde68a", backgroundColor: "#fffbeb" },
  cell: { padding: 6, fontSize: 8.5, color: "#374151" },
  numCell: { color: "#6b7280", fontFamily: "Helvetica-Bold" },
  strongCell: { color: "#111827", fontFamily: "Helvetica-Bold" },
  warnCell: { color: "#78350f", fontFamily: "Helvetica-Bold" },
  partyWrap: { flexDirection: "column", gap: 3 },
  partyLabel: { fontSize: 10, fontFamily: "Helvetica-Bold", color: "#111827" },
  partyLead: { fontSize: 8, color: "#6b7280" },
  partyMember: { fontSize: 8, color: "#374151", marginTop: 2 },
  partyNote: { fontSize: 8, color: "#92400e", fontFamily: "Helvetica-Bold", marginTop: 3 },
  stackedCell: { flexDirection: "column", gap: 3 },
  footer: { marginTop: 10, flexDirection: "row", justifyContent: "space-between", color: "#6b7280", fontSize: 8 },
})

const pdfDoorCols = {
  num: "6%",
  party: "40%",
  size: "7%",
  table: "13%",
  contact: "16%",
  flags: "10%",
  arrived: "8%",
}

const pdfExceptionCols = {
  num: "6%",
  party: "42%",
  size: "8%",
  contact: "18%",
  review: "26%",
}

function PdfPartyCell({ party }: { party: PartyPacket }) {
  const showMemberList = party.label !== party.leadName || party.size > 1
  return (
    <View style={pdfStyles.partyWrap}>
      <Text style={pdfStyles.partyLabel}>{party.label}</Text>
      {party.label !== party.leadName && <Text style={pdfStyles.partyLead}>Lead: {party.leadName}</Text>}
      {showMemberList && party.members.map((member) => {
        const tags = [
          member.is_primary ? "Lead" : "Guest",
          member.is_vip ? "VIP" : null,
          member.is_child || member.age_group ? "Child" : null,
        ].filter(Boolean)
        return (
          <Text key={member.id} style={pdfStyles.partyMember}>
            • {member.full_name}{tags.length > 0 ? ` - ${tags.join(" / ")}` : ""}
          </Text>
        )
      })}
      {party.note && <Text style={pdfStyles.partyNote}>Attention: {party.note}</Text>}
    </View>
  )
}

function PdfDoorPage({
  page,
  pageNumber,
  totalPages,
  eventTitle,
  eventDate,
  eventLocation,
  generatedAtLabel,
  summary,
}: {
  page: PageChunk<PartyPacket>
  pageNumber: number
  totalPages: number
  eventTitle: string
  eventDate?: string
  eventLocation?: string
  generatedAtLabel: string
  summary: ReturnType<typeof buildDoorModel>["summary"]
}) {
  return (
    <Page size="A4" style={pdfStyles.page}>
      <View style={pdfStyles.header}>
        <View style={pdfStyles.headerTop}>
          <View style={pdfStyles.titleBlock}>
            <Text style={pdfStyles.title}>{eventTitle}</Text>
            <View style={pdfStyles.metaRow}>
              {eventDate && <Text style={pdfStyles.metaText}>Date: {eventDate}</Text>}
              {eventLocation && <Text style={pdfStyles.metaText}>Venue: {eventLocation}</Text>}
              <Text style={pdfStyles.metaText}>Generated: {generatedAtLabel}</Text>
            </View>
          </View>
          <Text style={pdfStyles.headerLabel}>Door List</Text>
        </View>
        <View style={pdfStyles.badgeRow}>
          {[
            { label: "Attending Guests", value: summary.attendingGuests, bg: "#dcfce7", color: "#166534" },
            { label: "Attending Parties", value: summary.attendingParties, bg: "#e0f2fe", color: "#075985" },
            { label: "Pending Parties", value: summary.pendingParties, bg: "#fef3c7", color: "#92400e" },
            { label: "Assigned Tables", value: summary.assignedParties, bg: "#f3f4f6", color: "#374151" },
          ].map((item) => (
            <View key={item.label} style={[pdfStyles.badge, { backgroundColor: item.bg }]}>
              <Text style={[pdfStyles.badgeText, { color: item.color }]}>{item.label}: {item.value}</Text>
            </View>
          ))}
        </View>
        <View style={pdfStyles.noteBox}>
          <Text style={pdfStyles.noteText}>
            Admit only parties listed on these pages. Pending parties move to the exception sheet and require host approval before entry.
          </Text>
        </View>
      </View>

      <Text style={pdfStyles.sectionTitle}>Attending parties</Text>
      <View>
        <View style={pdfStyles.tableHeader}>
          <Text style={[pdfStyles.headerCell, { width: pdfDoorCols.num }]}>#</Text>
          <Text style={[pdfStyles.headerCell, { width: pdfDoorCols.party }]}>Party / Guests</Text>
          <Text style={[pdfStyles.headerCell, { width: pdfDoorCols.size }]}>Size</Text>
          <Text style={[pdfStyles.headerCell, { width: pdfDoorCols.table }]}>Table</Text>
          <Text style={[pdfStyles.headerCell, { width: pdfDoorCols.contact }]}>Contact</Text>
          <Text style={[pdfStyles.headerCell, { width: pdfDoorCols.flags }]}>Flags</Text>
          <Text style={[pdfStyles.headerCell, { width: pdfDoorCols.arrived, textAlign: "center" }]}>Arrived</Text>
        </View>
        {page.items.map((party, index) => (
          <View key={party.partyId} wrap={false} style={index % 2 === 0 ? pdfStyles.row : pdfStyles.rowAlt}>
            <Text style={[pdfStyles.cell, pdfStyles.numCell, { width: pdfDoorCols.num }]}>{page.startIndex + index + 1}</Text>
            <View style={[pdfStyles.cell, { width: pdfDoorCols.party }]}>
              <PdfPartyCell party={party} />
            </View>
            <Text style={[pdfStyles.cell, pdfStyles.strongCell, { width: pdfDoorCols.size }]}>{party.size}</Text>
            <Text
              style={
                party.tableLabel === "Unassigned"
                  ? [pdfStyles.cell, pdfStyles.warnCell, { width: pdfDoorCols.table }]
                  : [pdfStyles.cell, { width: pdfDoorCols.table }]
              }
            >
              {party.tableLabel}
            </Text>
            <View style={[pdfStyles.cell, pdfStyles.stackedCell, { width: pdfDoorCols.contact }]}>
              {party.contactLines.map((line, contactIndex) => <Text key={`${party.partyId}-pdf-contact-${contactIndex}`}>{line}</Text>)}
            </View>
            <View style={[pdfStyles.cell, pdfStyles.stackedCell, { width: pdfDoorCols.flags }]}>
              {party.flags.length > 0
                ? party.flags.map((flag) => <Text key={`${party.partyId}-pdf-flag-${flag}`} style={pdfStyles.strongCell}>{flag}</Text>)
                : <Text style={pdfStyles.metaText}>Standard</Text>}
            </View>
            <View style={[pdfStyles.cell, pdfStyles.stackedCell, { width: pdfDoorCols.arrived, alignItems: "center" }]}>
              {buildPdfCheckLines(party.size).map((line, lineIndex) => (
                <Text key={`${party.partyId}-pdf-check-${lineIndex}`}>{line}</Text>
              ))}
            </View>
          </View>
        ))}
      </View>

      <View style={pdfStyles.footer}>
        <Text>Primary check-in sheet</Text>
        <Text>Page {pageNumber} / {totalPages}</Text>
      </View>
    </Page>
  )
}

function PdfExceptionPage({
  page,
  pageNumber,
  totalPages,
  eventTitle,
  eventDate,
  eventLocation,
  generatedAtLabel,
}: {
  page: PageChunk<PartyPacket>
  pageNumber: number
  totalPages: number
  eventTitle: string
  eventDate?: string
  eventLocation?: string
  generatedAtLabel: string
}) {
  return (
    <Page size="A4" style={pdfStyles.page}>
      <View style={pdfStyles.headerException}>
        <View style={pdfStyles.headerTop}>
          <View style={pdfStyles.titleBlock}>
            <Text style={pdfStyles.title}>{eventTitle}</Text>
            <View style={pdfStyles.metaRow}>
              {eventDate && <Text style={pdfStyles.metaText}>Date: {eventDate}</Text>}
              {eventLocation && <Text style={pdfStyles.metaText}>Venue: {eventLocation}</Text>}
              <Text style={pdfStyles.metaText}>Generated: {generatedAtLabel}</Text>
            </View>
          </View>
          <Text style={pdfStyles.headerLabelWarn}>Exception Sheet</Text>
        </View>
        <View style={pdfStyles.noteWarnBox}>
          <Text style={pdfStyles.noteWarnText}>
            These parties are not confirmed. Pause check-in and confirm with the host or planner before admitting anyone from this list.
          </Text>
        </View>
      </View>

      <Text style={pdfStyles.sectionTitleWarn}>Pending / review required</Text>
      <View>
        <View style={pdfStyles.tableHeaderWarn}>
          <Text style={[pdfStyles.headerCell, { width: pdfExceptionCols.num }]}>#</Text>
          <Text style={[pdfStyles.headerCell, { width: pdfExceptionCols.party }]}>Party / Lead</Text>
          <Text style={[pdfStyles.headerCell, { width: pdfExceptionCols.size }]}>Size</Text>
          <Text style={[pdfStyles.headerCell, { width: pdfExceptionCols.contact }]}>Contact</Text>
          <Text style={[pdfStyles.headerCell, { width: pdfExceptionCols.review }]}>Review before entry</Text>
        </View>
        {page.items.map((party, index) => {
          const reviewText = party.note
            ? `Pending RSVP. ${party.note}`
            : "Pending RSVP. Confirm with the host before entry."
          return (
            <View key={party.partyId} wrap={false} style={index % 2 === 0 ? pdfStyles.rowWarn : pdfStyles.rowWarnAlt}>
              <Text style={[pdfStyles.cell, pdfStyles.numCell, { width: pdfExceptionCols.num }]}>{page.startIndex + index + 1}</Text>
              <View style={[pdfStyles.cell, { width: pdfExceptionCols.party }]}>
                <PdfPartyCell party={party} />
              </View>
              <Text style={[pdfStyles.cell, pdfStyles.strongCell, { width: pdfExceptionCols.size }]}>{party.size}</Text>
              <View style={[pdfStyles.cell, pdfStyles.stackedCell, { width: pdfExceptionCols.contact }]}>
                {party.contactLines.map((line, contactIndex) => <Text key={`${party.partyId}-pdf-pending-contact-${contactIndex}`}>{line}</Text>)}
              </View>
              <Text style={[pdfStyles.cell, pdfStyles.warnCell, { width: pdfExceptionCols.review }]}>{reviewText}</Text>
            </View>
          )
        })}
      </View>

      <View style={pdfStyles.footer}>
        <Text>Exception workflow</Text>
        <Text>Page {pageNumber} / {totalPages}</Text>
      </View>
    </Page>
  )
}

function GuestPdfDocument({
  guests,
  tables,
  eventTitle,
  eventDate,
  eventLocation,
  generatedAt,
}: {
  guests: GuestRow[]
  tables: TableRow[]
  eventTitle: string
  eventDate?: string
  eventLocation?: string
  generatedAt: Date
}) {
  const model = buildDoorModel(guests, tables)
  const generatedAtLabel = formatGeneratedAt(generatedAt)
  const doorPages = model.doorPages.length > 0 ? model.doorPages : [{ items: [], startIndex: 0 }]
  const totalPages = doorPages.length + model.exceptionPages.length

  return (
    <Document>
      {doorPages.map((page, index) => (
        <PdfDoorPage
          key={`pdf-door-${index}`}
          page={page}
          pageNumber={index + 1}
          totalPages={totalPages}
          eventTitle={eventTitle}
          eventDate={eventDate}
          eventLocation={eventLocation}
          generatedAtLabel={generatedAtLabel}
          summary={model.summary}
        />
      ))}
      {model.exceptionPages.map((page, index) => (
        <PdfExceptionPage
          key={`pdf-exception-${index}`}
          page={page}
          pageNumber={doorPages.length + index + 1}
          totalPages={totalPages}
          eventTitle={eventTitle}
          eventDate={eventDate}
          eventLocation={eventLocation}
          generatedAtLabel={generatedAtLabel}
        />
      ))}
    </Document>
  )
}

// ─── Main Modal ───────────────────────────────────────────────────────────────

export function ExportModal({ open, onClose, mode, guests, tables = [], eventTitle, eventDate, eventLocation }: ExportModalProps) {
  const [downloaded, setDownloaded] = useState(false)
  const [savingPdf, setSavingPdf]   = useState(false)
  const [generatedAt, setGeneratedAt] = useState(() => new Date())

  React.useEffect(() => {
    if (open) setGeneratedAt(new Date())
  }, [open])

  if (!open) return null

  function buildPrintHtml() {
    const printArea = document.getElementById("guest-print-area")
    if (!printArea) return null
    return `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { font-family: -apple-system, Arial, sans-serif; font-size: 11px; color: #111; background: #fff; margin: 0; padding: 0; }
  .print-page { box-shadow: none !important; margin: 0 auto !important; page-break-after: always; break-after: page; }
  .print-page:last-child { page-break-after: auto; break-after: auto; }
  table { page-break-inside: auto; }
  thead { display: table-header-group; }
  tr, td, th { break-inside: avoid; page-break-inside: avoid; }
</style>
</head><body>${printArea.innerHTML}</body></html>`
  }

  function handlePrint() {
    const html = buildPrintHtml()
    if (!html) return
    const iframe = document.createElement("iframe")
    iframe.style.cssText = "position:fixed;top:-9999px;left:-9999px;width:794px;height:1123px;border:none;"
    document.body.appendChild(iframe)
    const doc = iframe.contentDocument!
    doc.open(); doc.write(html); doc.close()
    iframe.contentWindow!.focus()
    iframe.contentWindow!.print()
    setTimeout(() => document.body.removeChild(iframe), 2000)
  }

  async function handleSaveAsPdf() {
    setSavingPdf(true)
    try {
      const blob = await pdf(
        <GuestPdfDocument
          guests={guests}
          tables={tables}
          eventTitle={eventTitle}
          eventDate={eventDate}
          eventLocation={eventLocation}
          generatedAt={generatedAt}
        />
      ).toBlob()
      const url = URL.createObjectURL(blob)
      const a   = document.createElement("a")
      const now = new Date().toLocaleDateString("en-GB").replace(/\//g, "-")
      a.href     = url
      a.download = `Door-List.${eventTitle} (${now}).pdf`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setSavingPdf(false)
    }
  }

  function handleExcelDownload() {
    const wb = XLSX.utils.book_new()

    // Sheet 1: Full guest list
    const headers = ["Full Name", "Primary?", "Status", "Meal", "Dietary Restrictions", "Hotel", "Shuttle", "Phone", "Email", "Notes", "Side", "Child?", "Age Group", "VIP", "RSVP Date"]
    const dataRows = guests.map(g => [
      g.full_name,
      g.is_primary ? "Yes" : "No",
      statusLabel(g.rsvp_status),
      g.meal_choice ?? "",
      (g.dietary_tags ?? []).join("; "),
      g.hotel ?? "",
      g.shuttle ?? "",
      g.phone ?? "",
      g.email ?? "",
      g.notes ?? "",
      g.side ?? "",
      g.is_child ? "Yes" : "No",
      g.age_group === "infant" ? "0-3" : g.age_group === "child" ? "3-12" : "",
      g.is_vip ? "Yes" : "No",
      formatDate(g.rsvp_at),
    ])
    const ws1 = XLSX.utils.aoa_to_sheet([headers, ...dataRows])

    // Set column widths
    ws1["!cols"] = [
      { wch: 28 }, { wch: 12 }, { wch: 14 }, { wch: 20 }, { wch: 22 },
      { wch: 20 }, { wch: 18 }, { wch: 16 }, { wch: 26 }, { wch: 22 },
      { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 8 },  { wch: 14 },
    ]
    XLSX.utils.book_append_sheet(wb, ws1, "All Guests")

    // Sheet 2: Attending only
    const attending = guests.filter(g => g.rsvp_status === "Attending")
    const ws2 = XLSX.utils.aoa_to_sheet([
      ["Full Name", "Meal", "Dietary", "Hotel", "Shuttle", "Phone"],
      ...attending.map(g => [
        g.full_name,
        g.meal_choice ?? "",
        (g.dietary_tags ?? []).join("; "),
        g.hotel ?? "",
        g.shuttle ?? "",
        g.phone ?? "",
      ])
    ])
    ws2["!cols"] = [{ wch: 28 }, { wch: 20 }, { wch: 22 }, { wch: 20 }, { wch: 18 }, { wch: 16 }]
    XLSX.utils.book_append_sheet(wb, ws2, "Attending")

    // Sheet 3: Summary stats
    const ws3 = XLSX.utils.aoa_to_sheet([
      ["Statistic", "Count"],
      ["Total Guests", guests.length],
      ["Attending", attending.length],
      ["Pending", guests.filter(g => g.rsvp_status === "Pending").length],
      ["Declined", guests.filter(g => g.rsvp_status === "Declined").length],
      ["VIP", guests.filter(g => g.is_vip).length],
      ["Children (0-3)", guests.filter(g => g.age_group === "infant").length],
      ["Children (3-12)", guests.filter(g => g.age_group === "child").length],
    ])
    ws3["!cols"] = [{ wch: 20 }, { wch: 10 }]
    XLSX.utils.book_append_sheet(wb, ws3, "Summary")

    const now = new Date()
    const dateStr = now.toLocaleDateString("en-GB").replace(/\//g, "-")
    const fileName = `Guest-List.${eventTitle} (${dateStr}).xlsx`
    XLSX.writeFile(wb, fileName)

    setDownloaded(true)
    setTimeout(() => setDownloaded(false), 2500)
  }

  const isPdf   = mode === "pdf"
  const isExcel = mode === "excel"

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div
              className="pointer-events-auto w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-border bg-background shadow-2xl overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
                <div className="flex items-center gap-3">
                  <div className={`h-8 w-8 rounded-xl flex items-center justify-center ${isPdf ? "bg-rose-500/10" : "bg-emerald-500/10"}`}>
                    {isPdf
                      ? <FileText className="h-4 w-4 text-rose-500" />
                      : <TableIcon className="h-4 w-4 text-emerald-500" />}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold">
                      {isPdf ? "PDF / Print - Door Ops Pack" : "Excel - Guest List"}
                    </h2>
                    <p className="text-xs text-muted-foreground/60 mt-0.5">
                      {isPdf ? "Door list plus exception sheet for A4 print" : "3 sheets: All guests · Attending · Summary"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="h-7 w-7 rounded-lg border border-border bg-muted/50 flex items-center justify-center hover:bg-muted transition-colors"
                >
                  <X className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-5">
                {isPdf ? (
                  <div className="rounded-xl border border-border bg-white p-6 shadow-sm overflow-auto max-h-[55vh]">
                    <PrintPreview
                      guests={guests}
                      tables={tables}
                      eventTitle={eventTitle}
                      eventDate={eventDate}
                      eventLocation={eventLocation}
                      generatedAt={generatedAt}
                    />
                  </div>
                ) : (
                  <ExcelPreview guests={guests} eventTitle={eventTitle} />
                )}
              </div>

              {/* Footer actions */}
                <div className="flex items-center justify-between gap-3 px-5 py-4 border-t border-border shrink-0 bg-muted/20">
                  <p className="text-[11px] text-muted-foreground/50">
                    {isPdf
                      ? "Main pages are optimized for check-in. Pending parties move to a separate exception sheet."
                      : `The downloaded file contains ${guests.length} guests across 3 Excel sheets.`}
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={onClose}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-muted-foreground hover:bg-muted transition-colors"
                    >
                      Cancel
                    </button>
                    {isPdf ? (
                      <>
                        <button
                          onClick={handlePrint}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg border border-rose-300 dark:border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-500/10 active:scale-95 transition-all"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Print
                        </button>
                            <button
                              onClick={handleSaveAsPdf}
                              disabled={savingPdf}
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-semibold hover:bg-rose-600 active:scale-95 transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              <FileDown className="h-3.5 w-3.5" />
                              {savingPdf ? "Generating…" : "Save as PDF"}
                            </button>
                      </>
                    ) : (
                      <button
                        onClick={handleExcelDownload}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 active:scale-95 transition-all shadow-sm"
                      >
                        {downloaded
                          ? <><Check className="h-3.5 w-3.5" />Downloaded!</>
                          : <><Download className="h-3.5 w-3.5" />Download Excel (.xlsx)</>}
                      </button>
                    )}
                  </div>
                </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

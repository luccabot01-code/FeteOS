"use client"

import { useState, useCallback, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Upload, FileText, AlertCircle, CheckCircle2, X, RefreshCw } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"

// ─── DB column definitions ────────────────────────────────────────────────────

const DB_COLUMNS = [
  { key: "full_name",    label: "Full Name",    required: true  },
  { key: "relation",     label: "Relation",     required: false },
  { key: "meal_choice",  label: "Meal Choice",  required: false },
  { key: "dietary_tags", label: "Dietary Tags (comma-sep.)", required: false },
  { key: "hotel",        label: "Hotel",        required: false },
  { key: "shuttle",      label: "Shuttle",      required: false },
  { key: "side",         label: "Side (bride/groom/mutual)", required: false },
] as const

type DBKey = typeof DB_COLUMNS[number]["key"]

interface ParsedRow {
  [header: string]: string
}

interface MappedGuest {
  full_name: string
  relation: string | null
  meal_choice: string | null
  dietary_tags: string[] | null
  hotel: string | null
  shuttle: string | null
  side: string | null
}

interface ImportWizardProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: string
  onSuccess: () => void
}

// ─── CSV / XLSX parser ────────────────────────────────────────────────────────

async function parseFile(file: File): Promise<{ headers: string[]; rows: ParsedRow[] }> {
  if (file.name.endsWith(".csv") || file.type === "text/csv") {
    return parseCSV(file)
  }
  // xlsx
  const XLSX = await import("xlsx")
  const buffer = await file.arrayBuffer()
  const wb = XLSX.read(buffer, { type: "array" })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const raw: string[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" })
  if (raw.length === 0) return { headers: [], rows: [] }
  const headers = raw[0].map(String)
  const rows = raw.slice(1).map((r) => {
    const obj: ParsedRow = {}
    headers.forEach((h, i) => { obj[h] = String(r[i] ?? "") })
    return obj
  })
  return { headers, rows }
}

function parseCSV(file: File): Promise<{ headers: string[]; rows: ParsedRow[] }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      const lines = text.split(/\r?\n/).filter((l) => l.trim())
      if (lines.length === 0) { resolve({ headers: [], rows: [] }); return }
      const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""))
      const rows = lines.slice(1).map((line) => {
        const values = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""))
        const obj: ParsedRow = {}
        headers.forEach((h, i) => { obj[h] = values[i] ?? "" })
        return obj
      })
      resolve({ headers, rows })
    }
    reader.onerror = reject
    reader.readAsText(file, "utf-8")
  })
}

// ─── Auto-mapping heuristic ───────────────────────────────────────────────────

function autoMap(headers: string[]): Partial<Record<DBKey, string>> {
  const mapping: Partial<Record<DBKey, string>> = {}
    const synonyms: Record<DBKey, string[]> = {
      full_name:    ["full name", "name", "guest", "guest name", "isim", "ad soyad", "full_name"],
      relation:     ["relation", "relationship", "role", "ilişki"],
      meal_choice:  ["meal", "food", "menu", "meal choice", "meal_choice", "yemek"],
      dietary_tags: ["dietary", "diet", "restrictions", "allergy", "allergies", "dietary_tags"],
      hotel:        ["hotel", "accommodation", "otel"],
      shuttle:      ["shuttle", "bus", "route", "servis"],
      side:         ["side", "affiliation", "taraf", "bride side", "groom side"],
    }
  for (const [dbKey, syns] of Object.entries(synonyms) as [DBKey, string[]][]) {
    for (const header of headers) {
      if (syns.some((s) => header.toLowerCase().includes(s.toLowerCase()))) {
        mapping[dbKey] = header
        break
      }
    }
  }
  return mapping
}

// ─── Component ────────────────────────────────────────────────────────────────

type Step = "upload" | "mapping" | "validation" | "done"

export function ImportWizard({ open, onOpenChange, eventId, onSuccess }: ImportWizardProps) {
  const [step, setStep]         = useState<Step>("upload")
  const [file, setFile]         = useState<File | null>(null)
  const [headers, setHeaders]   = useState<string[]>([])
  const [rows, setRows]         = useState<ParsedRow[]>([])
  const [mapping, setMapping]   = useState<Partial<Record<DBKey, string>>>({})
  const [parsing, setParsing]   = useState(false)
  const [importing, setImporting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const NONE = "__none__"

  function reset() {
    setStep("upload")
    setFile(null)
    setHeaders([])
    setRows([])
    setMapping({})
  }

  // ── Step 1: File chosen ──────────────────────────────────────────────────────
  const handleFile = useCallback(async (f: File) => {
    setFile(f)
    setParsing(true)
    try {
      const { headers: h, rows: r } = await parseFile(f)
      setHeaders(h)
      setRows(r.filter((row) => Object.values(row).some((v) => v.trim())))
      setMapping(autoMap(h))
      setStep("mapping")
    } catch {
      toast.error("Failed to parse file. Please check the format.")
    } finally {
      setParsing(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [handleFile])

  // ── Step 2: Mapping complete → validation ────────────────────────────────────
  function buildMappedGuests(): MappedGuest[] {
    return rows
      .map((row) => {
        const get = (key: DBKey): string => {
          const header = mapping[key]
          return header ? (row[header] ?? "").trim() : ""
        }
          const full_name = get("full_name")
          if (!full_name) return null
          const dietaryRaw = get("dietary_tags")
          return {
            full_name,
            relation: get("relation") || null,
            meal_choice: get("meal_choice") || null,
            dietary_tags: dietaryRaw
              ? dietaryRaw.split(/[,;|]/).map((t) => t.trim()).filter(Boolean)
              : null,
            hotel: get("hotel") || null,
            shuttle: get("shuttle") || null,
            side: get("side") || null,
          }
      })
      .filter((g): g is MappedGuest => g !== null)
  }

  // ── Step 3: Import ────────────────────────────────────────────────────────────
  async function handleImport() {
    const guests = buildMappedGuests()
    if (guests.length === 0) {
      toast.error("No valid guests found. Check column mapping.")
      return
    }

    setImporting(true)
    try {
      const supabase = createClient()

      // Each guest gets their own party
      const insertRows = guests.map((g) => {
        const isInfant = g.relation ? g.relation.toLowerCase().includes("infant") || g.relation.toLowerCase().includes("0-3") : false
        const isKid    = g.relation ? g.relation.toLowerCase().includes("child") && !isInfant : false
        const isChild  = isInfant || isKid
        const age_group: "infant" | "child" | null = isInfant ? "infant" : isKid ? "child" : null
        return {
          event_id: eventId,
          party_id: crypto.randomUUID(),
          full_name: g.full_name,
          is_primary: true,
          is_child: isChild,
          age_group,
          rsvp_status: "Pending" as const,
          meal_choice: g.meal_choice,
          dietary_tags: g.dietary_tags,
          relation: g.relation,
          hotel: g.hotel,
          shuttle: g.shuttle,
          side: g.side || null,
          is_vip: false,
          notes: null,
          phone: null,
          email: null,
        }
      })

      const { error } = await supabase.from("guests").insert(insertRows)
      if (error) {
        toast.error("Import failed.", { description: error.message })
        throw error
      }

      setStep("done")
      onSuccess()
    } catch (err) {
      console.error(err)
    } finally {
      setImporting(false)
    }
  }

    const mappedGuests = step === "validation" || step === "done" ? buildMappedGuests() : []


  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0 gap-0 border-border/80 bg-card backdrop-blur-xl" aria-describedby={undefined}>
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/60 bg-muted/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-foreground/10 flex items-center justify-center">
                <Upload className="h-4 w-4 text-foreground/70" />
              </div>
              <DialogTitle className="text-sm font-bold tracking-tight">Import Guests</DialogTitle>
            </div>

          </div>
        </DialogHeader>

        <div className="px-6 py-5 min-h-[300px]">
          <AnimatePresence mode="wait">
            {/* ── STEP 1: Upload ── */}
            {step === "upload" && (
              <motion.div
                key="upload"
                initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.22 }}
                className="flex flex-col gap-4"
              >
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                  className="border-2 border-dashed border-border/60 rounded-2xl p-12 flex flex-col items-center justify-center gap-3 hover:border-foreground/40 hover:bg-muted/20 transition-all cursor-pointer group"
                  onClick={() => fileRef.current?.click()}
                >
                  <div className="h-12 w-12 rounded-2xl bg-muted flex items-center justify-center group-hover:bg-muted/70 transition-colors">
                    {parsing ? (
                      <RefreshCw className="h-5 w-5 text-muted-foreground animate-spin" />
                    ) : (
                      <FileText className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-semibold text-foreground">
                      {parsing ? "Parsing file…" : "Drop your file here"}
                    </p>
                    <p className="text-[11px] text-muted-foreground/60 mt-0.5">
                      Accepts .csv or .xlsx files
                    </p>
                  </div>
                  {!parsing && (
                    <span className="text-[10px] px-3 py-1.5 rounded-lg border border-border bg-background text-muted-foreground font-medium">
                      Browse Files
                    </span>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.xlsx"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
                />
                <div className="rounded-xl bg-muted/30 border border-border/50 p-3">
                    <p className="text-[10px] font-semibold text-muted-foreground/60 mb-1.5 uppercase tracking-widest">Recognized columns (auto-mapped)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {DB_COLUMNS.map((c) => (
                      <span key={c.key} className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${c.required ? "bg-foreground/10 border-foreground/20 text-foreground/70" : "bg-muted border-border text-muted-foreground/60"}`}>
                        {c.label}{c.required ? " *" : ""}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ── STEP 2: Column mapping ── */}
            {step === "mapping" && (
              <motion.div
                key="mapping"
                initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.22 }}
                className="flex flex-col gap-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-foreground/80">
                    {file?.name} · <span className="text-muted-foreground font-normal">{rows.length} rows found</span>
                  </p>
                  <button
                    onClick={() => { setStep("upload"); setFile(null) }}
                    className="text-[10px] text-muted-foreground/60 hover:text-foreground transition-colors flex items-center gap-1"
                  >
                    <X className="h-3 w-3" /> Change file
                  </button>
                </div>

                <div className="rounded-xl border border-border/60 bg-muted/10 overflow-hidden">
                  <div className="grid grid-cols-2 px-4 py-2 border-b border-border/60 bg-muted/30">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Our Field</span>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Your Column</span>
                  </div>
                  <div className="divide-y divide-border/40">
                    {DB_COLUMNS.map((col) => (
                      <div key={col.key} className="grid grid-cols-2 items-center px-4 py-2.5 gap-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-medium text-foreground/80">{col.label}</span>
                          {col.required && <span className="text-rose-500 text-xs">*</span>}
                        </div>
                        <Select
                          value={mapping[col.key] ?? NONE}
                          onValueChange={(v) => setMapping((prev) => ({ ...prev, [col.key]: v === NONE ? undefined : v }))}
                        >
                          <SelectTrigger className="h-7 text-xs">
                            <SelectValue placeholder="—" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={NONE} className="text-xs text-muted-foreground">— Skip —</SelectItem>
                            {headers.map((h) => (
                              <SelectItem key={h} value={h} className="text-xs">{h}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Preview first 3 rows */}
                {rows.slice(0, 3).length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-widest">File Preview (first 3 rows)</span>
                    <div className="rounded-xl border border-border/50 overflow-auto max-h-[120px]">
                      <table className="w-full text-[10px]">
                        <thead>
                          <tr className="border-b border-border/60 bg-muted/30">
                            {headers.map((h) => (
                              <th key={h} className="px-3 py-1.5 text-left font-bold text-muted-foreground/60 whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {rows.slice(0, 3).map((row, i) => (
                            <tr key={i} className="border-b border-border/40 last:border-0 hover:bg-muted/20">
                              {headers.map((h) => (
                                <td key={h} className="px-3 py-1.5 text-foreground/70 whitespace-nowrap max-w-[120px] truncate">{row[h]}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <Button
                    size="sm"
                    className="text-xs h-8 bg-foreground text-background hover:opacity-90"
                    onClick={() => setStep("validation")}
                    disabled={!mapping.full_name}
                  >
                    Continue to Validation →
                  </Button>
                </div>
              </motion.div>
            )}

            {/* ── STEP 3: Validation ── */}
            {step === "validation" && (
              <motion.div
                key="validation"
                initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.22 }}
                className="flex flex-col gap-4"
              >
                {/* Summary */}
                <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-4 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-foreground">
                        {mappedGuests.length} guest{mappedGuests.length > 1 ? "s" : ""} found
                      </p>
                    <p className="text-[11px] text-muted-foreground/60 mt-0.5">
                      All guests will be set to <span className="font-semibold text-amber-500">Pending</span> status.
                    </p>
                  </div>
                </div>

                {/* Breakdown */}
                <div className="rounded-xl border border-border/60 overflow-hidden">
                  <div className="px-4 py-2 border-b border-border/60 bg-muted/30 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Preview</span>
                    <span className="text-[10px] text-muted-foreground/50">{mappedGuests.length} total</span>
                  </div>
                    <div className="max-h-[240px] overflow-y-auto divide-y divide-border/40">
                      {mappedGuests.map((g, i) => (
                          <div key={i} className="flex items-center justify-between px-4 py-2 hover:bg-muted/20">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-medium text-foreground/90">{g.full_name}</span>
                              {g.relation && (
                                <span className="text-[9px] text-muted-foreground/50">({g.relation})</span>
                              )}
                              {g.side && (
                                <span className="text-[9px] text-muted-foreground/50">
                                  · {g.side}
                                </span>
                              )}
                              {g.relation && g.relation.toLowerCase().includes("child") && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-500 font-semibold">child</span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              {g.meal_choice && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-muted border border-border font-medium">{g.meal_choice}</span>
                              )}
                            </div>
                          </div>
                      ))}
                    </div>
                </div>

                {mappedGuests.length === 0 && (
                  <div className="flex items-start gap-2 text-amber-500">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <p className="text-xs font-medium">No valid guests found. Go back and check your column mapping.</p>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setStep("mapping")}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    ← Back to Mapping
                  </button>
                  <Button
                    size="sm"
                    className="text-xs h-8 bg-foreground text-background hover:opacity-90"
                    onClick={handleImport}
                    disabled={importing || mappedGuests.length === 0}
                  >
                    {importing ? "Importing…" : `Import ${mappedGuests.length} Guests`}
                  </Button>
                </div>
              </motion.div>
            )}

            {/* ── STEP 4: Done ── */}
            {step === "done" && (
              <motion.div
                key="done"
                initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
                className="flex flex-col items-center justify-center gap-4 py-8"
              >
                <div className="h-16 w-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                </div>
                <div className="text-center">
                  <p className="text-base font-bold text-foreground">Import Complete!</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">
                    {mappedGuests.length} guests added to your list.
                  </p>
                </div>
                <Button
                  size="sm"
                  className="text-xs h-8 bg-foreground text-background hover:opacity-90"
                  onClick={() => { reset(); onOpenChange(false) }}
                >
                  Close
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  )
}

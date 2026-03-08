# Wedding Event OS — Kapsamlı Sistem Dokümantasyonu
**Proje:** Flor & Montana — Wedding RSVP Platform  
**Tarih:** 2026-03-01  
**Dizin:** `C:\Users\MSI\Desktop\WorkSpace\wedding-rsvp`  
**Supabase Proje ID:** `mlkvxthnljxlbjjubsam`

---

## 1. Core Philosophy — "Million-Dollar SaaS" UI/UX Yaklaşımı

### 1.1 Tasarım Dili
- **Glassmorphism:** Tüm kart ve overlay'ler `bg-white/80 dark:bg-slate-900/80 backdrop-blur-md` deseniyle yarı-saydam, bulanık arka plan kullanır. Tooltip'ler ve popover'lar `backdrop-blur-md shadow-xl` ile yüzer gibi durur.
- **Semantic Renk Sistemi:** Her operasyonel durum tutarlı bir renk koduna sahiptir:
  - 🟢 Emerald → Başarı / Onaylı / Yeterli kapasite
  - 🟡 Amber → Uyarı / Beklemede / Kesim tarihi yakın
  - 🔴 Rose/Red → Kriz / Kapasite aşımı / Yasaklı / Reddetme
  - 🔵 Indigo → Birincil eylem / Vurgu / Son 7 gün verisi
  - ⚫ Slate → Nötr / Onaylı / Dolu kapasite
- **Tipografi Hiyerarşisi:** Başlıklar `text-[9px] font-bold uppercase tracking-widest`, değerler `text-lg font-extrabold` veya `text-2xl font-black`, alt metinler `text-[10px] text-muted-foreground/60` formatında.
- **Animasyon Felsefesi:** Framer Motion `[0.22, 1, 0.36, 1]` ease curve'ü ("snappy spring") ile stagger animasyonları. Her tab geçişinde `opacity: 0 → 1, y: 10 → 0` ve `exit: opacity: 0, y: -6` transition'ı.
- **Touch-Friendly Tasarım:** 44px minimum tıklanabilir alan, `active:scale-95` feedback, `hover:scale-105` mikro-animasyonları. iPad öncelikli seating drag-drop.

### 1.2 Tema
- Light / Dark mode desteği: `dark:` prefix'li her utility class ile tam çift-tema.
- CSS token'ları `globals.css` içinde Tailwind v4 `@theme` ile tanımlanmış: `--background`, `--foreground`, `--card`, `--muted`, `--primary`, `--border` vb.
- `ThemeToggle` componenti tüm sayfalarda header'da bulunur.

---

## 2. Teknoloji Yığını

| Katman | Teknoloji | Versiyon |
|---|---|---|
| Framework | Next.js App Router + Turbopack | 16.0.10 |
| UI | React | 19.2.0 |
| Dil | TypeScript | ^5 |
| CSS | Tailwind CSS | ^4.1.9 |
| Database | Supabase (PostgreSQL) | @supabase/ssr 0.8.0 |
| Animasyon | Framer Motion | 12.23.27 |
| Bileşenler | shadcn/ui + Radix UI | — |
| Drag & Drop | @dnd-kit | ^6.3.1 |
| Grafikler | Recharts | 2.15.4 |
| Dosya Yükleme | Vercel Blob | 2.0.0 |
| Runtime | Bun | — |

---

## 3. Master Sayılar — Gerçeğin Tek Kaynağı (Source of Truth)

Bu sayılar `METRICS` dizisinde ve her tab'da tutarlı şekilde kullanılır:

```
Toplam Davetli:     150
Onaylı (Attending): 143  (95.3% response rate)
  └─ Yetişkinler:   131
  └─ Çocuklar:       12
Bekleyen (Pending):   6
Reddeden (Declined):  1

Oturma Planı:
  Oturan:           134  (seating tab'ında hesaplanır)
  Oturtulmamış:       9  (INITIAL_UNSEATED — 6 group, toplamda 9 kişi)

Oteller:
  Toplam Oda:        70  (50 Ritz + 20 Marriott)
  Rezerve:           57  (45 Ritz + 12 Marriott)
  Ritz-Carlton:      45/50 (90% — amber uyarı, cutoff 3 gün)
  Marriott Downtown: 12/20 (60% — indigo, cutoff 11 gün)

Servis (Shuttle):
  Toplam Yolcu:      54
  Route A (Ritz):    32/50 — Departed (emerald)
  Route B (Marriott):22/20 — OVER CAPACITY (rose kriz, +2 taşma)

Yemek Seçimleri:    143 toplam
  Filet Mignon:       65 (45%)
  Salmon:             48 (34%)
  Vegan Risotto:      18 (13%)
  Kids Menu:          12 ( 8%)

Ortalama Yanıt Süresi: 4.2 gün
RSVP Sağlığı:          Excellent
```

---

## 4. URL ve Dosya Yapısı

### 4.1 Rotalar
```
/                          → Ana sayfa (EventForm + HostLoginForm)
/rsvp/[slug]               → Misafir RSVP sayfası (public)
/dashboard/[slug]          → Host dashboard (auth-gated)
/dashboard/[slug]/edit     → Event düzenleme
/host-login                → Host giriş formu
/verify                    → Token doğrulama
/admin                     → Admin paneli
/admin/login               → Admin giriş sayfası
/interactive-demo          → İnteraktif demo (auth gereksiz)
```

### 4.2 API Routes
```
PATCH  /api/events/[id]    → Event güncelle
DELETE /api/events/[id]    → Soft-delete (is_active=false)
POST   /api/upload         → Vercel Blob dosya yükleme
POST   /api/host-logout    → Host oturumu kapat
```

### 4.3 Ana Demo Dosyası
```
app/interactive-demo/page.tsx   (1986 satır)
```
Tüm tab bileşenleri, mock data ve state bu tek dosyada yönetilir (Desktop-first demo fazı için).

---

## 5. Tip Sistemi (TypeScript Types)

```typescript
type TabKey = "overview" | "songs" | "seating" | "guests" | "hotels" | "shuttles" | "analytics"

// Seating
type AgeGroup = "0-3 yrs" | "3-12 yrs"
type AccompanyingGuest = { name: string; role: string; isChild: boolean; childAge?: AgeGroup }
type SGuest = { id: string; name: string; accompanying?: AccompanyingGuest[] }
type STable = { id: string; label: string; capacity: number; guests: SGuest[] }

// Guests
type AccompanyingMember = { name: string; relation: string; age: "Adult" | "3-12 yrs" | "0-3 yrs"; meal: string; allergy: string | null }
type MockGuest = { id: number; name: string; initials: string; group: string; status: "Attending" | "Pending" | "Declined"; meal: string; allergy: string | null; hotel: string; shuttle: string; color: string; accompanying: AccompanyingMember[] }

// Songs
type SongStatus = "must-play" | "approved" | "do-not-play"
type SongMoment = "Cocktail Hour" | "Dinner" | "Peak Party" | "First Dance" | "Last Song"
type SongEntry = { rank: number; title: string; artist: string; requests: number; genre: string; status: SongStatus; moments: SongMoment[] }

// Hotels
type RoomType = { total: number; booked: number }
type HotelData = { name: string; blockLabel: string; totalBooked: number; totalRooms: number; checkin: string; cutoffDate: string; cutoffDaysLeft: number; barColor: string; badge: { label: string; color: string }; code: string; inventory: Record<string, RoomType> }

// Shuttles
type ManifestPassenger = { id: number; name: string; initials: string; group: string; count: number; hotel: string }
```

---

## 6. Navigasyon ve Layout

### 6.1 Ana Tab Navigasyonu
```
NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Overview",  tab: "overview"  },
  { icon: Users,           label: "Guests",    tab: "guests"    },
  { icon: TableProperties, label: "Seating",   tab: "seating"   },
  { icon: Building2,       label: "Hotels",    tab: "hotels"    },
  { icon: MapPin,          label: "Shuttles",  tab: "shuttles"  },
  { icon: Music2,          label: "Songs",     tab: "songs"     },
  { icon: TrendingUp,      label: "Analytics", tab: "analytics" },
]
```
Aktif Tab: `bg-foreground text-background shadow-sm`
Pasif Tab: `text-muted-foreground hover:bg-muted hover:text-foreground`

### 6.2 Global State (InteractiveDemoPage)
```typescript
const [activeTab, setActiveTab]             // TabKey
const [selectedTable, setSelectedTable]     // STable | null — modal kontrolü
const [seatingTables, setSeatingTables]     // STable[] — tüm masalar
const [unseatedGuests, setUnseatedGuests]   // SGuest[] — oturtulmamış misafirler
const [exportOpen, setExportOpen]           // boolean — export dropdown
```

---

## 7. Tab: Overview

### 7.1 METRICS Kartları (3×2 grid)
Her kart `rounded-xl border border-border bg-background/70 p-3`:

| Kart | Değer | Alt Bilgi | Özel Element |
|---|---|---|---|
| RSVP Status | 143/150 | Confirmed | `text-emerald-500`: "Deadline in 3 days" |
| Meal Selections | 143 | Total Meals Locked | `text-emerald-500`: "Ready for Kitchen" |
| Seating Plan | 134/143 | Seated | Amber badge: "9 Guests Unseated" |
| Hotel Blocks | 57/70 | Rooms Booked | Sub: "Ritz-Carlton & Marriott" |
| Shuttle Transport | 54 | Passengers | `text-blue-500`: "2 Routes Planned" |
| Pending RSVPs | 6 | Awaiting Response | `text-rose-500`: "1 Declined" |

### 7.2 Critical Action Items
3 adet eylem kartı, `initial={{ opacity:0, x:-8 }} animate={{ opacity:1, x:0 }}` stagger:

1. **9 Unseated Guests** → Amber (Armchair icon) → `tab: "seating"`
2. **Ritz-Carlton 90% full** → Indigo (Building2 icon) → `tab: "hotels"`
3. **Route B Over Capacity** → Emerald (Bus icon) → `tab: "shuttles"`

Header: `animate-pulse` kırmızı nokta + "3 urgent" rose badge.
Her action butonu `onNavigate(item.tab)` ile tab geçişi yapar.

---

## 8. Tab: Guests

### 8.1 Filtre Sistemi

**Durum Filtreleri:**
```
All (150) | Attending (143) | Pending (6) | Declined (1)
```

**Smart Filter Popover:**
- Trigger button: `SlidersHorizontal` ikonu, aktif filtre varsa `"Filter • N"` gösterir
- `w-64 rounded-xl backdrop-blur-md shadow-xl` panel
- Dietary seçenekler: `["Peanut-Free", "Vegan", "Gluten-Free", "Dairy-Free"]`
- Logistics seçenekler: `["Ritz-Carlton", "Marriott", "Route A", "Route B"]`
- Aktif: `bg-indigo-500 border-indigo-500 text-white`
- Pasif: hover ile `border-indigo-400/60 text-indigo-600`
- Dışarı tıklanınca `mousedown` listener ile kapanır

**Filtre Mantığı:**
```typescript
// Dietary — allergy field'ında partial match ("-free" suffix kaldırılır)
guestAllergies = [g.allergy, ...g.accompanying.map(a => a.allergy)].filter(Boolean)
matches = dietaryFilters.every(f => guestAllergies.some(a =>
  a.toLowerCase().includes(f.toLowerCase().replace("-free","").trim()) || a === f
))

// Logistics — exact hotel + exact shuttle match
matchHotel   = filters.filter(f => f === "Ritz-Carlton" || f === "Marriott")
matchShuttle = filters.filter(f => f === "Route A" || f === "Route B")
```

### 8.2 Tablo Layout: `grid-cols-[2.2fr_0.9fr_2fr_1.8fr]`

**Sütun 1 — Guest/Group:**
- Renkli avatar circle (`bg-{color}`) + initials `text-[9px] font-bold text-white`
- Ad `text-[12px] font-bold`, grup `text-[10px] text-muted-foreground/70`
- Accompanying: `└` prefix, `border-l-2 border-border` girinti, `(relation, age)` ek bilgi

**Sütun 2 — Status Badge:**
```
Attending → bg-emerald-500/10 border-emerald-500/20 text-emerald-600
Pending   → bg-amber-500/10 border-amber-500/20 text-amber-600
Declined  → bg-rose-500/10 border-rose-500/20 text-rose-600
```
Alt: `N guests` sayısı (accompanying varsa)

**Sütun 3 — Meal & Dietary:**
- Pending/Declined: `—` (muted, font-light)
- Allergy badge: `bg-red-500/10 text-red-600 border border-red-500/20` + `AlertCircle` (8px)

**Sütun 4 — Logistics:**
- `Building2` (10px) + hotel adı
- `Bus` (10px) + route adı

### 8.3 MOCK_GUESTS Verisi (12 kayıt)
```
id:1  Ahmet Yılmaz     (Attending, Filet Mignon, Peanut, Ritz, Route A, +2)
id:2  Elena Rossi      (Attending, Vegan Risotto, Gluten-Free, Grand Hyatt, Route B)
id:3  James Holt       (Attending, Filet Mignon, null, Ritz, Route A, +1 Shellfish)
id:4  Priya Sharma     (Attending, Vegan Risotto, Dairy, Grand Hyatt, Route B, +2)
id:5  Tom Kowalski     (Attending, Chicken Supreme, null, Ritz, Route A, +3)
id:6-11: Pending guests (meal/hotel/shuttle: "—")
id:12 Sophie Durant    (Declined, +1)
```

---

## 9. Tab: Seating

### 9.1 Matematiksel Hesaplamalar
```typescript
groupHeadcount(g) = 1 + (g.accompanying?.length ?? 0)
groupAdults(g)    = 1 + accompanying.filter(a => !a.isChild).length
groupChildren(g)  = accompanying.filter(a => a.isChild).length
tableHeadcount(guests) = guests.reduce((sum, g) => sum + groupHeadcount(g), 0)
```

**Toplam Oturan:** `tables.reduce((s,t) => s + tableHeadcount(t.guests), 0)` = 134  
**Oturtulmamış:** 9 kişi (6 RSVP grubu)

### 9.2 12 Masa Konfigürasyonu
```
t1:  VIP Table 1        cap:10  4 groups
t2:  Groom Family       cap:12  6 groups
t3:  Bride Family       cap:10  4 groups
t4:  Groom Uni Friends  cap:12  5 groups
t5:  Bride HS Friends   cap:12  5 groups
t6:  Work Colleagues    cap:10  4 groups
t7:  Groom HS Friends   cap:10  5 groups
t8:  International      cap:12  6 groups
t9:  Bride Uni Friends  cap:12  5 groups
t10: Extended Family    cap:10  5 groups
t11: Childhood Friends  cap:12  5 groups
t12: VIP Table 2        cap:20  9 groups
```

**INITIAL_UNSEATED (9 kişi):**
```
g1: Ahmet Yılmaz (×3: +Zeynep Yılmaz, +Burak Yılmaz)
g2: Elena Rodriguez (×2: +Marco Rodriguez)
g3: James Holt (×1)
g4: Michael Scott (×1)
g5: Sarah Connor (×1)
g6: Olivia Chen (×1)
```

### 9.3 TableSVGIcon — Monochrome Mimari Tasarım

**Renk Felsefesi:** Tüm masalarda tek tip `GUEST_DOT_FILLED = "#64748b"` (slate-500). Gökkuşağı yok, mimari sadelik.

**Geometri:**
```
Canvas: W=80, H=68
Masa yüzeyi: TABLE_W=42, TABLE_H=24, rx=5
Koltuk yarıçapı: SEAT_R=5
Üst sıra: Math.ceil(capacity/2) koltuk
Alt sıra: Math.floor(capacity/2) koltuk
Koltuk boşluğu (üst): TABLE_W / (topCount + 1)
```

**Durum Renkleri:**
```typescript
// Normal dolu koltuk:
dotColor = GUEST_DOT_FILLED  // #64748b

// Drop hedefi:
dotColor = "#6366f1"  // indigo
tableFill = "rgba(99,102,241,0.10)"
tableStroke = "#6366f1"
dashed border: strokeDasharray="4 3" opacity="0.6"

// Dolu masa:
tableFill = "rgba(0,0,0,0.06)"
tableStroke = "#d1d5db"

// Normal boş:
tableFill = "rgba(255,255,255,0.07)"
tableStroke = "#e2e8f0"

// Boş koltuk: fill="transparent", opacity=0.35
```

SVG filter: `drop-shadow(0 2px 4px rgba(0,0,0,0.10))`

### 9.4 Masa Kartı (SeatingTableCircle)
```
Dolu masa:    opacity-70 hover:opacity-90
Drop hedefi:  bg-primary/10 ring-2 ring-primary/50
              shadow-[0_0_18px_rgba(99,102,241,0.25)]
              animate-pulse iç ring
Masa adı:     line-clamp-2 (uzun isimler için 2 satır kırpma)
Alt bar:      w-10 h-0.5 progress bar
```

### 9.5 Drag & Drop Mantığı
```typescript
// Framer Motion drag, dragSnapToOrigin, dragMomentum=false, dragElastic=0
onDrag:    getTableAtPoint(pageX, pageY) → setDropTarget(tableId)
onDragEnd: handleDrop(guest, x, y)
           → capacity check: tableHeadcount + groupHeadcount <= capacity
           → setDroppedId (exit animation trigger)
           → setTables (add guest)
           → setTimeout 200ms → setUnseated (remove guest)
           
whileDrag: { scale: 1.08, zIndex: 9999, boxShadow: "0 16px 40px rgba(0,0,0,0.28)" }
whileHover: { scale: 1.03 }

// Drop animasyonu (başarılı):
exit: { opacity: 0, scale: 0.5, y: -8, filter: "blur(4px)", duration: 0.18 }
// Normal çıkış:
exit: { opacity: 0, x: 10, scale: 0.88, duration: 0.2 }
```

**Drag Card Badge'leri:**
```
Yetişkinler: bg-foreground/[0.07] → "NA" (N=count)
Çocuk 0-3:  bg-blue-500/10 border-blue-400/30 text-blue-600 → "1C"
Çocuk 3-12: bg-emerald-500/10 border-emerald-400/30 text-emerald-600 → "1C"
```

### 9.6 Seating Table Modal

`absolute inset-0 z-40` backdrop + `z-50` modal (tab alanını tam kaplar):

**Header:** Küçük TableSVGIcon + masa adı + filled/capacity + progress bar

**Guest Row:**
```
Avatar: h-6 w-6 rounded-full bg-slate-100 dark:bg-slate-800
        initials: g.name.split(" ").slice(0,2).map(n=>n[0].toUpperCase()).join("")
        text-[8px] font-bold text-slate-500

Toplam: (+N) suffix gri
Remove: h-5 w-5 rounded-full border — HER ZAMAN görünür (hover gerekmez)
        hover: border-red-400/60 bg-red-500/10

Çocuk badge:
  "0-3 yrs"  → bg-blue-50 border-blue-300/50 text-blue-600
  "3-12 yrs" → bg-emerald-50 border-emerald-300/50 text-emerald-600
  Format: "Child: {age}"
```

**Remove Logic:**
```typescript
removeFromTable(guestId, tableId):
  setSeatingTables → filter out guest from table
  setSelectedTable → sync modal (filter from modal state)
  setUnseatedGuests → add removed guest back
```

**Footer:** Occupancy bar, `N seats available`

---

## 10. Tab: Hotels

### 10.1 Hotel Verileri

**The Ritz-Carlton:**
```
totalBooked: 45 / totalRooms: 50 (90%)
cutoffDate: "Mar 10", cutoffDaysLeft: 3  → AMBER uyarı (≤7 kural)
barColor: "bg-foreground/80"
badge: "90% booked" → bg-amber-500/10 text-amber-600
blockCode: "CHAPMAN26"
inventory:
  King Bed:  18/20
  Twin Bed:  17/20
  Suite:     10/10  → "Sold Out" (rose badge)
```

**Marriott Downtown:**
```
totalBooked: 12 / totalRooms: 20 (60%)
cutoffDate: "Mar 12", cutoffDaysLeft: 11 → Nötr gri (>7 kural)
barColor: "bg-indigo-500"
badge: "60% booked" → bg-indigo-500/10 text-indigo-600
blockCode: "CH-WED"
inventory:
  King Bed:    7/8
  Twin Bed:    4/8
  Deluxe King: 1/4
```

### 10.2 Cut-off Uyarı Mantığı
```typescript
cutoffDaysLeft <= 7:  // AMBER — acil
  "bg-amber-500/10 border-amber-500/30 text-amber-600"
  + clock SVG ikonu
  + "Cut-off: {date} ({N} days left)"

cutoffDaysLeft > 7:   // GRİ — bilgi
  "bg-muted border-border/60 text-muted-foreground/60"
  + "Cut-off: {date}"
```

### 10.3 Room Inventory Progress Bars
```typescript
soldOut = data.booked >= data.total

soldOut:  bar="bg-rose-500/70", badge="Sold Out" rose
normal:   bar="bg-foreground/40"
animation: motion.div width 0→pct%, spring delay: 0.3 + i*0.12
```

### 10.4 "View Guests" Hover (Touch-Friendly)
```
// Masaüstü: varsayılan gizli, hover'da görünür
// Mobil (default): her zaman görünür
className="opacity-100 lg:opacity-0 lg:group-hover/row:opacity-100
           group-hover/row:text-primary transition-all"
// + "ArrowRight" ikonu inline
```

### 10.5 Block Code Copy
```typescript
copiedCode state: null → code → 1800ms → null
UI: Copy (11px) → Check (emerald-500) ikon geçişi
```

---

## 11. Tab: Shuttles

### 11.1 Route Verileri
```typescript
Route A: Ritz-Carlton → Venue, 18:30, 32/50 pax, "Departed"
Route B: Marriott → Venue, 18:45, 22/20 pax, "Waiting" — KRİZ
```

### 11.2 Durum Badge Mantığı
```typescript
isOver (passengers > capacity):
  "Over Capacity" — bg-rose-500/15 border-rose-500/30 text-rose-600
isDeparted (status === "Departed"):
  "Departed"      — bg-emerald-500/10 text-emerald-600
else:
  "Waiting"       — bg-amber-500/10 text-amber-600
```

**Route B Kriz Görsel Durumu:**
```
Kart border:  border-rose-400/40
İç banner:    bg-rose-500/10 border-rose-500/20 + AlertCircle
Bus ikonu:    bg-rose-500/15 text-rose-500
Progress bar: bg-rose-500, barPct = Math.min(rawPct, 100) = 100%
rawPct göster: 110% (22/20 * 100)
```

### 11.3 Overflow Algoritması
```typescript
function getPassengerRows(routeId, capacity):
  let cumulative = 0
  return manifest.map(p => {
    cumulative += p.count
    return { ...p, isOverflow: cumulative > capacity }
  })

// Route B manifest (toplam 11 group):
// Rows 1-10: toplam 19 pax → normal
// Row 11: Dana Popescu ×3 → cumulative=22 > 20 → isOverflow=true
```

### 11.4 Manifest Modal

**Overflow Separator:**
```
"⚠ Capacity Limit Reached (20 pax)"
bg-rose-100/80 border-y border-rose-300
```

**Overflow Row:**
```
Container: bg-rose-50 border-l-2 border-l-rose-500
Avatar:    bg-rose-100 text-rose-600 ring-2 ring-rose-300
İsim:      text-rose-700 font-semibold
Badge:     "Overflow" — bg-rose-100 border-rose-300 text-rose-600 rounded-full font-bold uppercase
```

**Buton Mantığı:**
```typescript
isOverflow → "Reassign" — bg-rose-600 text-white hover:bg-rose-700 shadow-sm
normal     → "Move"     — bg-white text-slate-600 hover:bg-slate-100
```

**Modal Boyut:** `max-w-md max-h-[85vh]`, `fixed inset-0 z-[100/101]`

---

## 12. Tab: Songs — Professional DJ Briefing System

### 12.1 Mock Song Data (5 şarkı)
```typescript
{ rank:1, title:"Dancing Queen",          artist:"ABBA",               requests:8, status:"must-play",   moments:["Peak Party"] }
{ rank:2, title:"Can't Stop the Feeling", artist:"Justin Timberlake",  requests:6, status:"approved",    moments:["Cocktail Hour"] }
{ rank:3, title:"Uptown Funk",            artist:"Bruno Mars",         requests:5, status:"approved",    moments:[] }
{ rank:4, title:"September",              artist:"Earth, Wind & Fire", requests:4, status:"do-not-play", moments:[] }
{ rank:5, title:"Sweet Caroline",         artist:"Neil Diamond",       requests:3, status:"approved",    moments:["Dinner"] }
```

### 12.2 Status Pill — Blacklist Sistemi

**Döngü:** `STATUS_CYCLE = ["approved", "must-play", "do-not-play"]`  
Her tıklamada `(idx + 1) % 3` ile ilerler.

**Pill Stilleri:**
```typescript
"must-play":   "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 font-bold"
"approved":    "bg-slate-100 dark:bg-slate-800 border-slate-300 text-slate-500 font-semibold"
"do-not-play": "bg-red-500/15 border-red-500/40 text-red-600 font-bold"
```

**Pill Label'ları:** `🟢 Must Play` / `⚪ Approved` / `🔴 Do Not Play`

**BLACKLIST GÖRSEL EFEKTI (isDNP):**
```typescript
const isDNP = s.status === "do-not-play"

// Satır container:
className={`... ${isDNP ? "opacity-40" : ""}`}

// Başlık:
className={`... ${isDNP ? "line-through decoration-red-500" : ""}`}

// Moment picker: {!isDNP && <MomentPicker />}
```

**Header Sayaçları:**
```
mustPlayCount → bg-emerald-500/10 text-emerald-600 (her zaman görünür)
blacklistCount → bg-red-500/10 text-red-600 (sadece count > 0 ise)
```

### 12.3 Moment Tag Sistemi

**5 Moment ve Renkleri:**
```typescript
"Cocktail Hour": "bg-sky-50    text-sky-600    border-sky-200"    (dark: sky-500/10)
"Dinner":        "bg-amber-50  text-amber-600  border-amber-200"  (dark: amber-500/10)
"Peak Party":    "bg-indigo-50 text-indigo-600 border-indigo-200" (dark: indigo-500/10)
"First Dance":   "bg-rose-50   text-rose-600   border-rose-200"   (dark: rose-500/10)
"Last Song":     "bg-emerald-50 text-emerald-600 border-emerald-200"
```

**MomentBadge (kaldırma):**
- Tıklanınca `removeMoment(title, moment)` çağrılır
- X ikonu: `opacity-0 group-hover/badge:opacity-100 transition-opacity`

**MomentPicker (ekleme):**
```typescript
available = MOMENT_OPTIONS.filter(m => !current.includes(m))
// Hepsi atanmışsa: return null (gizlenir)

"+ Moment" — dashed border-indigo-400/50 text-indigo-500
Dropdown: AnimatePresence, w-36, scale 0.95→1, y 4→0
```

### 12.4 Guest Request Tooltip

**GUEST_REQUESTS haritası:**
```
"Dancing Queen":          8 misafir
"Can't Stop the Feeling": 6 misafir
"Uptown Funk":            5 misafir
"September":              4 misafir
"Sweet Caroline":         3 misafir
```

**Tooltip Mantığı:**
```typescript
onMouseEnter → setTooltipSong(s.title)
onMouseLeave → setTooltipSong(null)
// Koşul: tooltipSong === s.title && guests.length > 0

// Konum: bottom-[calc(100%+4px)], left-0, w-44, z-50
// Animasyon: opacity:0 scale:0.95 y:4 → opacity:1 scale:1 y:0
// İçerik: indigo-400 nokta + misafir adı (text-[10px])
```

Mini istek bar: `width = (requests/8) * 32px` (max 32px)

### 12.5 Export DJ Brief
```
Dosya: DJ_Brief_ChapmanWedding.txt
Format:
  DJ BRIEF — CHAPMAN WEDDING
  ================================
  ★ MUST PLAY
    • {title} – {artist} ({N} req) | {moments}
  ✓ APPROVED
    • ...
  ✗ DO NOT PLAY (BLACKLIST)
    • ...
  Generated: {longDateFormat}
```
Blob → `URL.createObjectURL` → gizli `<a>` → `.click()` → cleanup

### 12.6 Tablo Layout
`grid-cols-[1.5rem_1fr_auto_auto]`  
`#` | `Song/Artist + req` | `Vibe/Moment` | `Status`

---

## 13. Tab: Analytics

### 13.1 Özet Kartlar (3 adet, `grid-cols-3`)

**Pending RSVPs:** `animate-pulse` rose badge `"⚠ Needs follow-up"` — en yüksek dikkat seviyesi

**Total Guests:** 143, trend SVG ikonu + `+12 this week` (text-indigo-400)

**Accommodation:** 57 rooms, `+5 this week` (text-emerald-500)

### 13.2 Smart Insights Row
```
Background: bg-gradient-to-r from-indigo-500/5 via-slate-500/5 to-emerald-500/5
Border: border-indigo-200/50 dark:border-indigo-500/20
```

**3 Metrik (dikey çizgilerle ayrılmış):**
```
Zap     → "Response Rate"    → "95.3%"    → sub:"143/150"       → badge:"Excellent" emerald
Clock   → "Avg Response Time"→ "4.2 days" → sub:"from invitation"→ badge: yok
ShieldCheck → "RSVP Health"  → "Excellent"→ sub:"No critical gaps"→ badge:"On track" emerald
```

### 13.3 RSVP Velocity Area Chart (Recharts)

**Ham Veri:** `VELOCITY_RAW = [2,0,3,1,4,2,5,3,6,4,7,5,8,6,9,7,8,6,7,5,6,4,5,3,4,2,3,2,2,1]`  
(30 günlük günlük RSVP sayısı, toplamda 143)

**Türetilmiş Veri:**
```typescript
VELOCITY_CHART_DATA = VELOCITY_RAW.map((daily, i) => ({
  day: i,
  daily,
  cumulative: sum of days 0..i,   // 0'dan 143'e artış
  label: milestone labels,        // "30d", "21d", "14d", "7d", "Today"
  isRecent: i >= 23               // son 7 gün ayırt etme (legend için)
}))
```

**SVG Gradyanlar:**
```
gradRecent: #6366f1 (indigo) 45%→2% opacity  (son 7 gün)
gradOld:    #94a3b8 (slate)  30%→2% opacity  (ilk 23 gün)
gradCumul:  #34d399 (emerald)20%→0% opacity  (kümülatif)
```

**Chart Yapısı:**
```jsx
<AreaChart height={100} margin={{ left: -28 }}>
  <CartesianGrid vertical={false} strokeOpacity={0.06} />
  <XAxis dataKey="label" — sadece milestone'lar />
  <YAxis />
  <Tooltip content={<VelocityTooltip />} />
  <Area dataKey="daily"      stroke="#94a3b8" fill="url(#gradOld)"   />
  <Area dataKey="cumulative" stroke="#34d399" fill="url(#gradCumul)" strokeDasharray="4 3" />
</AreaChart>
```

**Legend (header'da):**
```
⬜ Last 7d   → bg-indigo-400/60 (h-2 w-4 rounded-sm)
⬜ Earlier   → bg-slate-300/60 dark:bg-slate-600/60
── Cumulative → bg-emerald-400 (h-0.5 w-4)
```

### 13.4 Meal Distribution
Animated bar'lar, `motion.div width: 0→pct%`:
```
Filet Mignon: 65 (45%) → from-foreground/80 to-foreground
Salmon:       48 (34%) → from-indigo-400 to-indigo-600
Vegan:        18 (13%) → from-emerald-400 to-emerald-600
Kids Menu:    12 ( 8%) → from-amber-400 to-amber-500
delay: 0.15 + i*0.08, ease: [0.22, 1, 0.36, 1]
```

### 13.5 Guest Composition Donut Charts

**Recharts Pie Config:** `innerRadius={26} outerRadius={40} paddingAngle={3} startAngle={90} endAngle={-270} stroke="none"`

**Chart A — Age Split:**
```
Adults:   131 → #6366f1 (indigo-500)
Children:  12 → #a5b4fc (indigo-300)
Center: "143" / "guests"
```

**Chart B — Affiliation:**
```
Groom's Side: 75 → #0ea5e9 (sky-500)
Bride's Side: 68 → #f472b6 (pink-400)
Center: "2" / "sides"
```

**DonutCenter SVG Component:**
```jsx
<text fontSize={14} fontWeight={800}>{value}</text>   // bold büyük
<text fontSize={8} opacity={0.5}>{label}</text>        // gri küçük
```

**Stagger Animasyon (tüm analytics):**
```typescript
containerVariants: { hidden: {}, visible: { staggerChildren: 0.08, delayChildren: 0.05 } }
itemVariants: {
  hidden: { opacity: 0, y: 18, scale: 0.97 },
  visible: { opacity: 1, y: 0, scale: 1, spring: { stiffness: 340, damping: 26 } }
}
```

---

## 14. Supabase Entegrasyonu

### 14.1 Bağlantı Bilgileri
```
Proje ID:    mlkvxthnljxlbjjubsam
URL:         https://mlkvxthnljxlbjjubsam.supabase.co
Bölge:       us-east-1
Status:      ACTIVE_HEALTHY
```

**Environment Variables (.env.local):**
```
NEXT_PUBLIC_SUPABASE_URL=https://mlkvxthnljxlbjjubsam.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 14.2 Supabase Client Türleri
```typescript
// lib/supabase/client.ts — Browser (anon key, cookie-based)
createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// lib/supabase/server.ts — Server Components / Server Actions
createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  cookies: { getAll, setAll }  // Next.js cookies() API
})

// lib/supabase/admin.ts — Admin işlemleri (service role, full access)
createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
```

### 14.3 İki Ayrı Auth Sistemi

**Host Auth (lib/auth/host-session.ts):**
```
Cookie adı: "host_session" (HttpOnly)
Doğrulama: host_tokens tablosunda token match
getHostSession()   → cookie'den oku, DB'de doğrula
requireHostSession() → geçersizse /host-login'e redirect
```

**Admin Auth (app/admin/login/actions.ts):**
```
Cookie adı: "admin_session" (HttpOnly)
Doğrulama: env var ile şifre karşılaştırması
```

---

## 15. Kritik CSS Kalıpları

### Pill Badge
```
text-[9px] font-semibold px-1.5 py-0.5 rounded-full border leading-none
+ semantik renk class'ları
```

### Glassmorphism Panel / Tooltip
```
bg-white/80 dark:bg-slate-900/80 backdrop-blur-md
border border-slate-200 dark:border-slate-700
shadow-xl rounded-xl
```

### Section Başlığı
```
text-[9px] font-bold uppercase tracking-widest text-muted-foreground/60
```

### Animated Progress Bar
```jsx
<div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
  <motion.div
    className="h-full rounded-full bg-gradient-to-r ..."
    initial={{ width: 0 }}
    animate={{ width: `${pct}%` }}
    transition={{ duration: 0.65, delay: 0.15 + i*0.08, ease: [0.22, 1, 0.36, 1] }}
  />
</div>
```

### Tab Geçiş Animasyonu
```jsx
<motion.div
  initial={{ opacity: 0, y: 10 }}
  animate={{ opacity: 1, y: 0 }}
  exit={{ opacity: 0, y: -6 }}
  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
>
```

### Stagger Container
```typescript
containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } }
}
itemVariants = {
  hidden: { opacity: 0, y: 18, scale: 0.97 },
  visible: { opacity: 1, y: 0, scale: 1,
             transition: { type: "spring", stiffness: 340, damping: 26 } }
}
```

---

## 16. Bileşen Bağımlılık Haritası

```
InteractiveDemoPage (root state holder)
├── State: activeTab, selectedTable, seatingTables, unseatedGuests, exportOpen
│
├── TabOverview         (read-only: METRICS, CRITICAL_ACTIONS)
│   └── onNavigate(tab) → setActiveTab
│
├── TabGuests           (local state: search, statusFilter, filterOpen, filters)
│   └── MOCK_GUESTS, DIETARY_OPTIONS, LOGISTICS_OPTIONS
│
├── TabSeating          (props: selectedTable, setSelectedTable, tables, setTables, unseated, setUnseated)
│   ├── SeatingTableCircle (table, isDropTarget, tableRef, onSelect)
│   │   └── TableSVGIcon (capacity, filled, isDropTarget, isFull)
│   └── SeatingTableModal (table, onClose, onRemoveGuest)
│       └── TableSVGIcon
│
├── TabHotels           (local state: copiedCode)
│   └── MOCK_HOTELS
│
├── TabShuttles         (local state: activeManifest)
│   └── ManifestModal (route, onClose)
│       └── getPassengerRows(routeId, capacity)
│
├── TabSongs            (local state: songs[], tooltipSong)
│   ├── StatusPill (status, onClick)
│   ├── MomentBadge (moment, onRemove)
│   └── MomentPicker (current, onAdd)
│
└── TabAnalytics        (no props, static data)
    ├── VelocityTooltip (active, payload)
    └── DonutCenter (cx, cy, value, label)
```

---

## 17. Mobil / Responsive Plan (Sonraki Faz)

Bu dokümantasyon **Desktop-first** fazını kapsar. Bir sonraki mobilfazda uygulanacaklar:

| Özellik | Desktop (Mevcut) | Mobil (Planlanan) |
|---|---|---|
| Navigasyon | Dikey sidebar | Alt tab bar (5 ikon + overflow) |
| Seating layout | SVG masa grid'i | Kaydırmalı liste |
| Seating etkileşim | Drag & drop | Tap-to-assign |
| Tablo sütunlar | 4 sütun grid | Accordion tek sütun |
| Modal'lar | `absolute inset-0` | `fixed inset-0` bottom-sheet |
| Tooltip'ler | hover | Longpress (500ms) |
| Grafik yükseklik | h-[100px] | h-[160px] |
| Kart hover | `whileHover={{ y:-2 }}` | Dokunmatik ripple |

---

*Bu dokümantasyon başka bir AI veya geliştirici tarafından sıfırdan okunarak projeyi devam ettirebilmek için hazırlanmıştır. Tüm mock datalar, CSS mantığı, state akışı, matematiksel bağımlılıklar ve master sayılar eksiksiz belgelenmiştir.*

# CLEANUP_LOG_V2.md — Wedding OS Total System Purification

**Date:** 2026-03-03  
**Status:** Zero-Error State Achieved ✅

---

## PHASE 1: THE PURGE — Deleted Files & Routes

### Routes Deleted
| Route | Reason |
|---|---|
| `app/about/` | Not in keep list |
| `app/cookie-policy/` | Not in keep list |
| `app/privacy-policy/` | Not in keep list |
| `app/terms/` | Not in keep list |
| `app/rsvp/` | Not in keep list |
| `app/dashboard/` | Not in keep list |
| `app/host-login/` | Not in keep list |
| `app/verify/` | Not in keep list |
| `app/verify-email/` | Not in keep list |
| `app/api/qa-test/` | Not in keep list |
| `app/api/migrate-catering/` | Not in keep list |

### Root Files Deleted
| File | Reason |
|---|---|
| `app/actions.tsx` | Event-creation actions tied to deleted /dashboard route |
| `VIXENOS_DOCUMENTATION.txt` | Redundant legacy doc |

---

## PHASE 2: BUGS FOUND & FIXED

### Bug 1 — VELOCITY_RAW Mathematical Mismatch
- **Location:** `app/interactive-demo/page.tsx`, `VELOCITY_RAW` array
- **Bug:** Array summed to 130, but chart label read "143 total confirmed"
- **Fix:** Adjusted 6 peak-band values (+2, +2, +3, +2, +2, +2) → new sum = **143** ✅

### Bug 2 — Route A Passenger Count Off-by-One
- **Location:** `TabShuttles` route definitions, Route A
- **Bug:** `passengers: 32` but the actual manifest (14 entries) summed to 33
- **Fix:** `passengers: 32` → `passengers: 33` ✅

### Bug 3 — Shuttle Total Shown as 54 in 3 Places
- **Location:** Overview METRICS card, Shuttles tab header, Analytics "Accommodation" sub-text
- **Bug:** Total shuttle pax displayed as 54 everywhere (Route A 32 + Route B 22 = 54)
- **Fix:** All three locations updated to **55** (33 + 22) ✅

### Bug 4 — Ghost State in removeFromTable
- **Location:** `InteractiveDemoPage.removeFromTable()` function
- **Bug:** `removedGuest` was captured inside a `setSeatingTables` functional updater (async). By the time `setUnseatedGuests` ran, the variable could still be `undefined`, silently dropping the guest from the unseated panel.
- **Fix:** Resolved `removedGuest` synchronously from `seatingTables` (current render state) **before** any `setState` calls. Deduplication guard added (`if (prev.some(...)) return prev`). ✅

### Bug 5 — Dead Redirects in auth.ts
- **Location:** `app/actions/auth.ts`
- **Bug:** `signIn` redirected to `/dashboard` (deleted). `signUp` redirected to `/verify-email` (deleted). `signOut` revalidated `/dashboard`.
- **Fix:** `signIn` → redirect `/`. `signUp` → redirect `/login?verify=1`. `signOut` → revalidate `/`. ✅

### Bug 6 — TypeScript `any` in Events API Route
- **Location:** `app/api/events/[id]/route.ts`
- **Bug:** `updateData: any` — untyped object passed to Supabase update
- **Fix:** Changed to `updateData: Record<string, unknown>` ✅

---

## PHASE 2: MASTER NUMBERS — LOCKED ✅

| Number | Value | Verified |
|---|---|---|
| Total Invited | 150 | ✅ |
| Total Confirmed | 143 | ✅ |
| Total Seated | 134 | ✅ (63 primary + 71 accompanying) |
| Total Unseated | 9 | ✅ (6 primary + 3 accompanying) |
| Shuttle Passengers | 55 | ✅ (Route A: 33, Route B: 22) |
| Hotel Rooms | 57/70 | ✅ |

---

## SURVIVING PROJECT STRUCTURE

```
app/
├── page.tsx                    # Landing page (/)
├── HomePageClient.tsx          # Landing page client component
├── layout.tsx                  # Root layout
├── globals.css                 # Global styles
├── login/page.tsx              # Auth: Login
├── register/page.tsx           # Auth: Register
├── interactive-demo/page.tsx   # Interactive Demo (/interactive-demo)
├── actions/
│   ├── auth.ts                 # Auth server actions
│   └── upload.ts               # Upload server action
└── api/
    ├── events/[id]/route.ts    # Event CRUD API
    ├── host-logout/route.ts    # Logout API
    └── upload/route.ts         # File upload API
```

---

## Supabase Connection
- **Project:** supabase-lightBlue-lamp (`mlkvxthnljxlbjjubsam`)
- **Region:** us-east-1
- **Status:** ACTIVE_HEALTHY ✅
- **Env vars:** All present in `.env.local`

# Preset Perfect — Custom EQ Tune-Up Platform

An all-in-one platform for custom headphone/IEM EQ presets, community tuning, and AI-powered sound recommendations.

---

## What It Does

**Preset Perfect** helps audiophiles get the perfect sound from their headphones. Users can order custom EQ presets tuned by professionals, explore a massive headphone catalog, create and share their own EQ tunes, and chat with an AI assistant that generates parametric EQ presets on the fly.

---

## Core Features

### 🎧 Custom EQ Service (Paid Orders)
- **Package selection & Stripe checkout** — users pick a tier (Standard, Pro, etc.) and pay.
- **Intake form** — collects headphone model, music genres, sound preferences, listening habits, and reference tracks.
- **Order dashboard** — tracks order status, displays deliverables (preset files, screenshots, tutorial links), and supports revision requests.
- **Admin panel** — lets admins manage orders, update statuses, and deliver files.

### 📊 Headphone Catalog & Frequency Viewer
- **3,000+ headphone models** synced from Squig.link via a backend sync function.
- **Interactive frequency response graph** — view raw FR curves, compare multiple models side-by-side, toggle smoothing, and inspect specific frequencies.
- **Variant support** — models with multiple pads/tips/channels are handled automatically.
- **Simple & Pro modes** — a beginner-friendly view and a detailed view with full EQ controls.

### 🎛️ Parametric EQ Editor
- **10-band parametric EQ** with adjustable frequency, gain, Q factor, and filter type (peak, low-shelf, high-shelf, etc.).
- **Preamp control** with auto-negative preamp to prevent clipping.
- **Target curve overlays** — compare your EQ against Harman, Diffuse Field, and other targets.
- **Export presets** in multiple formats (AutoEQ, Wavelet, PowerAmp, etc.).

### 🤖 TuneBot — AI EQ Assistant
- **Conversational chatbot** powered by Google Gemini via Lovable AI gateway.
- **Generates structured EQ presets** using AI tool calling — users describe their desired sound and get a ready-to-use parametric EQ.
- **One-click "Apply to Viewer"** — presets are encoded into a URL and loaded directly into the frequency viewer.
- **Audio engineering expertise** — understands frequency ranges, headphone characteristics, and genre-specific tuning.

### 👥 Community & Social
- **User profiles** with usernames, bios, and avatars.
- **Save & share tunes** — create EQ presets, publish them publicly or keep them private.
- **Fork tunes** — build on someone else's preset with attribution.
- **Like & save** — engage with community presets.
- **Follow system** — follow other tuners and see their latest work in your feed.
- **Explore page** — discover popular and recent community tunes.

### 🎵 Free Taste Test
- A free quiz-style flow that collects sound preferences (bass, treble, genres, pain points) and generates starter presets — used as a lead-gen funnel.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS, shadcn/ui, Radix primitives |
| Routing | React Router v7 |
| State/Data | TanStack Query, React Context |
| Backend | Lovable Cloud (Supabase) |
| Database | PostgreSQL with Row-Level Security |
| Auth | Supabase Auth (email/password) |
| AI | Google Gemini via Lovable AI gateway |
| Charts | Recharts |
| Storage | Supabase Storage (file uploads) |

---

## Database Tables

| Table | Purpose |
|-------|---------|
| `headphone_models` | Catalog of 3,000+ headphones with FR curve references |
| `curve_cache` | Cached frequency response data for fast loading |
| `orders` | Customer orders for custom EQ presets |
| `intake` | Detailed sound preference questionnaires per order |
| `deliverables` | Preset files and assets delivered to customers |
| `revisions` | Revision requests and feedback on deliverables |
| `profiles` | User profiles (username, bio, avatar) |
| `tunes` | Community EQ presets with filters, targets, and metadata |
| `tune_likes` | Like/heart engagement on tunes |
| `tune_saves` | Bookmarked/saved tunes |
| `follows` | User-to-user follow relationships |
| `free_trials` | Free taste test submissions |
| `user_roles` | Role-based access control (admin, user) |
| `index_metadata` | Sync status tracking for the headphone catalog |

---

## Backend Functions

| Function | Purpose |
|----------|---------|
| `eq-chat` | Streams AI chat completions for TuneBot; supports tool calling for structured EQ preset generation. Requires authentication. |
| `sync-squiglink` | Syncs headphone model data from Squig.link API into the database. Admin-only. |

---

## Key Pages

| Route | Page |
|-------|------|
| `/` | Landing page with hero, packages, FAQ, testimonials |
| `/catalog` | Searchable headphone catalog |
| `/viewer` | Interactive frequency response viewer + EQ editor |
| `/explore` | Community tune discovery |
| `/library` | User's saved and created tunes |
| `/profile/:username` | Public user profile |
| `/tune/:id` | Individual tune detail page |
| `/auth` | Login / signup |
| `/checkout` | Stripe-powered checkout flow |
| `/intake/:orderId` | Post-purchase intake form |
| `/orders` | Customer order dashboard |
| `/admin` | Admin order management panel |

---

## Security

- All user-facing tables are protected with **Row-Level Security (RLS)** policies.
- Admin access is enforced via a `has_role()` database function — never client-side checks.
- Edge functions validate authentication tokens before processing requests.
- Input validation and message limits on the AI chat endpoint.
- Signed URLs used for private file access (no public bucket exposure).

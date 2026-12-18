# Hop-On SG — System Overview

Overview of **Hop-On SG Bus Transit Tracker** ([hop-on-sg.app](https://hop-on-sg.app/)).

---

## 1. Purpose

To help Singapore commuters catch their buses effortlessly by turning real-time LTA transit data into instant, glanceable arrival times, crowd and accessibility indicators, route diagrams, and live bus maps — without ads or clutter.

Guided by four design pillars:
- **Effortless** — Minimal cognitive load, immediate scannability, and one-tap access to frequent commutes.
- **Purpose-driven** — Every UI element serves a real commuter need.
- **User-Centric** — Built for people on the move, with nearby discovery, saved favorites, and clear status cues.
- **Reliable** — Honest data freshness indicators, graceful fallbacks, and automatic live updates.

---

## 2. Components

### Frontend Framework
- **React 18 + Vite + Tailwind CSS v4** (`src/App.jsx`, `src/main.jsx`): Mobile-first single-page web application (PWA) managing client-side view state, live polling, and responsive layouts.

### Static & Local Data
- **Singapore Bus Stop Dataset** (`public/data/busstops.csv`): Bus stop codes, descriptions, road names, and GPS coordinates.
- **Local Persistence** (`src/utils/favorites.js`, `src/i18n/LanguageContext.jsx`): Browser `localStorage` storing saved bus stops (`hopon_fav_stops`), favorite stop-specific bus services (`hopon_fav_services`), per-stop pinned top bus (`hopon_pinned_bus`), selected language (`hopon_lang`), and UI preferences.

### External Services
- **Backend API**: Proxies LTA DataMall for live bus arrivals, nearby services, and route coordinates.
- **Browser Geolocation API**: Determines the commuter's current location (with a graceful fallback to Orchard Road).
- **OpenStreetMap Tiles**: Free, API-key-free cartography powering the interactive maps.

### UI Views & Primitives
- **Stop Discovery** (`src/components/Landingpage.jsx`, `src/components/NearbyServices.jsx`): Search across all stops, **Nearby** (within 500m), **Saved** favorites, **A–Z**, and **Services**.
- **Live Arrivals & Route Node Graph** (`src/components/Dashboardpage.jsx`): A **Coming Next** top-3 arrival strip (1st, 2nd, 3rd soonest buses), single-bus **Pin to top** control, color-coded arrival tiles (ETA, crowd load, plain-language bus type `Single` / `Double` / `Bendy`, wheelchair accessibility), and a two-tone stop-by-stop transit diagram.
- **Interactive Maps** (`src/components/RouteMap.jsx`, `src/components/BusLocationMap.jsx`, React-Leaflet): Google Maps-inspired route view (light blue for passed segments, deep blue for upcoming segments), stop nodes, live bus locations with load-colored next-bus timing pills, and tactile focus controls.
- **Multi-Language Layer** (`src/i18n/`, `src/components/LanguageSwitcher.jsx`): React Context-based switching across Singapore's four official languages (**English**, **中文**, **Bahasa Melayu**, **தமிழ்**) while keeping official English LTA stop names aligned with physical bus stop signage.
- **Motion Layer** (`src/components/beui/MotionPrimitives.jsx`, `src/components/beui/motionConfig.js`): Copy-and-own Framer Motion spring primitives respecting `prefers-reduced-motion`.

---

## 3. Interactions

```mermaid
flowchart LR
  GPS["Browser Geolocation"] --> Discovery["Stop Discovery\n(LandingPage)"]
  CSV["busstops.csv"] --> Discovery
  Storage["localStorage\n(Favorites)"] <--> Discovery
  Storage <--> Dashboard["Live Arrivals & Node Graph\n(DashboardPage)"]
  Discovery -->|"Select Stop / Saved Service"| Dashboard
  Backend["Backend API\n(LTA DataMall)"] <-->|"Poll every 15s"| Dashboard
  Backend -->|"Route & Stop Coords"| Maps["Interactive Maps\n(RouteMap & BusLocationMap)"]
  Dashboard -->|"View Route / Live Buses"| Maps
  OSM["OpenStreetMap Tiles"] --> Maps
```

- **Location → Discovery**: GPS coordinates combine with `busstops.csv` (via Haversine distance) to rank stops within 500m and estimate walking times, falling back to Orchard Road if location is unavailable.
- **Selection → Live Polling**: Selecting a stop opens its dashboard and polls the backend every 15 seconds, updating arrival countdowns, seat availability, and live bus positions automatically.
- **Personalization Loop**: Pinning a bus to the top of a stop's dashboard, starring stops/services, and selecting a preferred language (`EN / 中文 / BM / தமிழ்`) write to `localStorage`, feeding back into the **Saved** tab, locking the chosen bus at the top of arrivals above favorites, and adapting the UI language across all views.
- **Drill-down & Switching**: Tapping any bus service transitions smoothly from live arrivals → route node graph → live route map, while the service switcher lets commuters jump horizontally between services at the same stop without losing context.

# Hop-On SG Bus Transit Tracker

Real-time Singapore bus arrival tracker built for effortless daily commuting — live at **[hop-on-sg.app](https://hop-on-sg.app/)**.

## System Overview

### Purpose
To help Singapore commuters catch their buses effortlessly by turning real-time LTA transit data into instant, glanceable arrival times, crowd and accessibility indicators, route diagrams, and live bus maps — without ads or clutter.

### Components
- **Frontend Framework**: Built with **React 18** (`src/App.jsx`), bundled with **Vite**, and styled with **Tailwind CSS v4** as a mobile-first single-page web application (PWA).
- **Static & Local Data**: `public/data/busstops.csv` for Singapore bus stops and `localStorage` (`src/utils/favorites.js`, `src/i18n/LanguageContext.jsx`) for saved stops, pinned bus services, and preferred language.
- **External Services**: Backend API proxying LTA DataMall, Browser Geolocation API, and OpenStreetMap tiles.
- **UI Views & Primitives**:
  - **Stop Discovery** (`Landingpage.jsx`, `NearbyServices.jsx`): Search, Nearby (within 500m), Saved, A–Z, and Nearby Services.
  - **Live Arrivals & Route Node Graph** (`Dashboardpage.jsx`): **Coming Next** top-3 arrival strip (1st, 2nd, 3rd soonest buses), single-bus **Pin to top** control, color-coded arrival tiles (ETA, crowd load, plain-language `Single` / `Double` / `Bendy`, WAB), and stop-by-stop transit route diagram.
  - **Interactive Maps** (`RouteMap.jsx`, `BusLocationMap.jsx`, React-Leaflet): Live bus locations, load-colored next-bus timing pills, two-tone route paths, stop nodes, and quick service switching.
  - **Multi-Language Support** (`src/i18n/`, `LanguageSwitcher.jsx`): React Context-based switching between **English**, **中文**, **Bahasa Melayu**, and **தமிழ்**.
  - **Motion Layer** (`src/components/beui/`): Framer Motion spring-based micro-interactions respecting `prefers-reduced-motion`.

### Interactions
- **Location → Discovery**: GPS coordinates combine with `busstops.csv` (Haversine distance) to rank stops within 500m and estimate walking time, with an automatic fallback to Orchard Road.
- **Selection → Live Polling**: Selecting a stop polls live arrival data every 15 seconds to keep countdowns, load indicators, and bus locations up to date.
- **Personalization Loop**: Pinning a bus to the top of a stop, starring stops/services, and choosing a language (`EN / 中文 / BM / தமிழ்`) persist to `localStorage`, populating the **Saved** tab, keeping your pinned bus at the very top of arrivals, and translating the interface across all views.
- **Drill-down & Switching**: Commuters move smoothly from live arrivals → route node graph → live route map, and can switch between services at the same stop with one tap.

See [docs/SYSTEM_OVERVIEW.md](docs/SYSTEM_OVERVIEW.md) for the full system overview and interaction diagram.

## Development

```bash
npm install
npm run dev
```

## Build & Deploy

```bash
npm run build
npm run deploy
```

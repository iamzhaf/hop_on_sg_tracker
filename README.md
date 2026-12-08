# Hop-On SG Bus Transit Tracker

Real-time Singapore bus arrival tracker built for effortless daily commuting — live at **[hop-on-sg.app](https://hop-on-sg.app/)**.

## System Overview

A system is characterised by three core aspects: **Purpose**, **Elements**, and **Interactions**.

### Purpose
To help Singapore commuters catch their buses effortlessly by turning real-time LTA transit data into instant, glanceable arrival times, crowd and accessibility indicators, route diagrams, and live bus maps — without ads or clutter.

### Elements
- **Static & Local Data**: `public/data/busstops.csv` for Singapore bus stops and `localStorage` (`src/utils/favorites.js`) for saved stops and pinned bus services.
- **External Services**: Backend API proxying LTA DataMall, Browser Geolocation API, and OpenStreetMap tiles.
- **UI Views & Primitives**:
  - **Stop Discovery** (`Landingpage.jsx`, `NearbyServices.jsx`): Search, Nearby (within 500m), Saved, A–Z, and Nearby Services.
  - **Live Arrivals & Route Node Graph** (`Dashboardpage.jsx`): Live arrival cards (ETA, crowd load, deck type, WAB) and stop-by-stop transit route diagram.
  - **Interactive Maps** (`RouteMap.jsx`, `BusLocationMap.jsx`): Live bus locations, two-tone route paths, stop nodes, and quick service switching.
  - **Motion Layer** (`src/components/beui/`): Spring-based micro-interactions respecting `prefers-reduced-motion`.

### Interactions
- **Location → Discovery**: GPS coordinates combine with `busstops.csv` (Haversine distance) to rank stops within 500m and estimate walking time, with an automatic fallback to Orchard Road.
- **Selection → Live Polling**: Selecting a stop polls live arrival data every 15 seconds to keep countdowns, load indicators, and bus locations up to date.
- **Personalization Loop**: Starring stops or services persists to `localStorage`, populating the **Saved** tab and pinning favorite services to the top of a stop's arrivals list.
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

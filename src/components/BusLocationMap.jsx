import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L, { divIcon } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import MarkerClusterGroup from 'react-leaflet-cluster';
import { ArrowLeft, Maximize2, Crosshair } from 'lucide-react';
import { motion } from 'framer-motion';
import { BEUI_SPRING } from './beui/motionConfig';
import { TactileButton } from './beui/MotionPrimitives';
import { useLanguage } from '../i18n/useLanguage';

function BusMapController({ bounds, focusTarget, focusTick }) {
  const map = useMap();

  useEffect(() => {
    if (bounds && bounds.length >= 2) {
      map.fitBounds(bounds, {
        paddingTopLeft: [40, 92],
        paddingBottomRight: [40, 84],
        maxZoom: 16,
        animate: true,
      });
    }
  }, [map, bounds]);

  useEffect(() => {
    if (!focusTarget || focusTick === 0) return;
    if (focusTarget.type === 'bounds' && focusTarget.coords?.length >= 2) {
      map.fitBounds(focusTarget.coords, {
        paddingTopLeft: [40, 92],
        paddingBottomRight: [40, 84],
        maxZoom: 16,
        animate: true,
      });
    } else if (focusTarget.type === 'point' && Array.isArray(focusTarget.coord)) {
      map.flyTo(focusTarget.coord, 16, { duration: 0.65 });
    }
  }, [map, focusTarget, focusTick]);

  return null;
}

export default function BusLocationMap({ services, onBack, stoplocation, busstopdetails }) {
  const { t } = useLanguage();
  const [focusTarget, setFocusTarget] = useState(null);
  const [focusTick, setFocusTick] = useState(0);

  const toTitleCase = (text = '') =>
    text
      .replace(/-/g, ' ')
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

  const BusStopIcon = useMemo(
    () =>
      L.divIcon({
        html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:24px;height:24px;">
          <span style="position:absolute;inset:-4px;border-radius:50%;background:rgba(220,38,38,0.22);"></span>
          <span style="position:relative;width:16px;height:16px;border-radius:50%;background:#dc2626;border:3px solid white;box-shadow:0 2px 8px rgba(220,38,38,0.45);"></span>
        </div>`,
        className: '',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      }),
    []
  );

  const createCustomClusterIcon = (cluster) => {
    return new divIcon({
      html: `
        <div style="display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:22px;background:#0f172a;border:2.5px solid white;box-shadow:0 3px 10px rgba(15,23,42,0.3);color:white;font-size:12px;font-weight:700;">
          ${cluster.getChildCount()}
        </div>
      `,
      className: '',
      iconSize: [44, 44],
      iconAnchor: [22, 22],
    });
  };

  const stopCoord = useMemo(() => {
    if (stoplocation && stoplocation.latitude && stoplocation.longitude) {
      const lat = parseFloat(stoplocation.latitude);
      const lng = parseFloat(stoplocation.longitude);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) return [lat, lng];
    }
    return [1.3521, 103.8198];
  }, [stoplocation]);

  const validBusPoints = useMemo(() => {
    if (!services?.location?.length) return [];
    return services.location
      .map((loc, index) => {
        if (!Array.isArray(loc) || loc.length < 2) return null;
        const lat = parseFloat(loc[0]);
        const lng = parseFloat(loc[1]);
        if (Number.isNaN(lat) || Number.isNaN(lng) || (lat === 0 && lng === 0)) return null;
        return {
          coord: [lat, lng],
          busNumber: services.serviceno[index],
          arrival: services.arrivals[index],
          load: services.loads?.[index],
        };
      })
      .filter(Boolean);
  }, [services]);

  const getLoadColorHex = (load) => {
    if (load === 'low') return '#10b981';
    if (load === 'medium') return '#d97706';
    if (load === 'high') return '#e11d48';
    return '#0f172a';
  };

  const allBounds = useMemo(() => {
    const pts = [stopCoord, ...validBusPoints.map((b) => b.coord)];
    return pts.length >= 2 ? pts : null;
  }, [stopCoord, validBusPoints]);

  const triggerFocus = useCallback((target) => {
    setFocusTarget(target);
    setFocusTick((t) => t + 1);
  }, []);

  const formatArrival = (time) => {
    if (time === 0) return t('arrShort');
    if (time === 1) return `1 ${t('minShort')}`;
    if (time == null) return 'N/A';
    return `${time} ${t('minShort')}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-40 bg-slate-100"
    >
      <MapContainer
        center={stopCoord}
        zoom={15}
        zoomControl={false}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a> contributors"
        />

        <BusMapController
          bounds={allBounds}
          focusTarget={focusTarget}
          focusTick={focusTick}
        />

        {validBusPoints.length > 0 && (
          <MarkerClusterGroup chunkedLoading iconCreateFunction={createCustomClusterIcon}>
            {validBusPoints.map(({ coord, busNumber, arrival, load }, index) => {
              const arrivalLabel = formatArrival(arrival);
              const loadHex = getLoadColorHex(load);

              const busIcon = L.divIcon({
                html: `
                  <div style="display:flex;flex-direction:column;align-items:center;gap:3px;">
                    <div style="width:40px;height:40px;border-radius:20px;display:flex;align-items:center;justify-content:center;background:#0f172a;border:2.5px solid white;box-shadow:0 3px 10px rgba(15,23,42,0.28);color:white;font-size:13px;font-weight:700;">
                      ${String(busNumber)}
                    </div>
                    <div style="padding:1px 7px;border-radius:999px;background:${loadHex};color:white;font-size:10px;font-weight:700;white-space:nowrap;border:1.5px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.2);">
                      ${String(arrivalLabel)}
                    </div>
                  </div>
                `,
                className: '',
                iconSize: [56, 62],
                iconAnchor: [28, 20],
              });

              return (
                <Marker
                  key={`${busNumber}-${index}`}
                  position={coord}
                  icon={busIcon}
                />
              );
            })}
          </MarkerClusterGroup>
        )}

        <Marker position={stopCoord} icon={BusStopIcon} zIndexOffset={400} />
      </MapContainer>

      {/* Compact Top Overlay */}
      <motion.div
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={BEUI_SPRING}
        className="absolute top-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-xl z-[1000]"
      >
        <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-md border border-slate-200/90 px-3.5 py-2.5 flex items-center gap-3">
          <TactileButton
            onClick={onBack}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </TactileButton>

          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-slate-900 truncate">
              {toTitleCase(busstopdetails?.description)}
            </h2>
            <p className="text-xs font-mono text-slate-500 tabular-nums">
              {busstopdetails?.busStopCode} ·{' '}
              {validBusPoints.length === 1
                ? t('oneBusLive')
                : t('busesLive', { count: validBusPoints.length })}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Right-side Tactile Map Controls */}
      <motion.div
        initial={{ opacity: 0, x: 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={BEUI_SPRING}
        className="absolute right-3 top-1/2 -translate-y-1/2 z-[1000] flex flex-col gap-2"
      >
        {allBounds && (
          <TactileButton
            onClick={() => triggerFocus({ type: 'bounds', coords: allBounds })}
            className="w-10 h-10 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-md text-slate-700 hover:text-slate-900 flex items-center justify-center cursor-pointer"
            aria-label="Fit all buses"
            title="Fit all buses"
          >
            <Maximize2 className="w-4 h-4" />
          </TactileButton>
        )}

        <TactileButton
          onClick={() => triggerFocus({ type: 'point', coord: stopCoord })}
          className="w-10 h-10 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-md text-slate-700 hover:text-slate-900 flex items-center justify-center cursor-pointer"
          aria-label="Center on bus stop"
          title="Center on bus stop"
        >
          <Crosshair className="w-4 h-4" />
        </TactileButton>
      </motion.div>

      {/* Compact Bottom Legend */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={BEUI_SPRING}
        className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000]"
      >
        <div className="bg-white/95 backdrop-blur-md rounded-full border border-slate-200/90 shadow-md px-4 py-2 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
            {t('stop')}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            {t('seats')}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            {t('standing')}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            {t('crowded')}
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

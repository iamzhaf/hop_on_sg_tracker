import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowLeft,
  ArrowRight,
  Repeat,
  Maximize2,
  Crosshair,
  Bus,
  Loader,
  Plus,
  Minus,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { BEUI_SPRING } from './beui/motionConfig';
import { TactileButton } from './beui/MotionPrimitives';
import { useLanguage } from '../i18n/useLanguage';

const API_URL = import.meta.env.VITE_BACKEND_API_URL;

const buildMockRoute = (service) => {
  const baseLat = parseFloat(service.Latitude) || 1.3521;
  const baseLng = parseFloat(service.Longitude) || 103.8198;

  const coords = [
    [baseLat, baseLng],
    [baseLat + 0.002, baseLng + 0.001],
    [baseLat + 0.004, baseLng - 0.0005],
    [baseLat + 0.006, baseLng + 0.0015],
  ];

  return { coords, center: [baseLat + 0.003, baseLng + 0.0005] };
};

function MapViewController({ bounds, focusTarget, focusTick }) {
  const map = useMap();

  useEffect(() => {
    if (bounds && bounds.length >= 2) {
      map.fitBounds(bounds, {
        paddingTopLeft: [44, 96],
        paddingBottomRight: [56, 110],
        maxZoom: 16,
        animate: true,
      });
    }
  }, [map, bounds]);

  useEffect(() => {
    if (!focusTarget || focusTick === 0) return;
    if (focusTarget.type === 'bounds' && focusTarget.coords?.length >= 2) {
      map.fitBounds(focusTarget.coords, {
        paddingTopLeft: [44, 96],
        paddingBottomRight: [56, 110],
        maxZoom: 16,
        animate: true,
      });
    } else if (focusTarget.type === 'point' && Array.isArray(focusTarget.coord)) {
      map.flyTo(focusTarget.coord, 16, { duration: 0.65 });
    } else if (focusTarget.type === 'zoomIn') {
      map.zoomIn();
    } else if (focusTarget.type === 'zoomOut') {
      map.zoomOut();
    }
  }, [map, focusTarget, focusTick]);

  return null;
}

export default function RouteMap({
  service,
  direction,
  onBack,
  onBackToArrivals,
  userLocation,
  availableServices = [],
  onSelectService,
}) {
  const { t } = useLanguage();
  const [routeCoords, setRouteCoords] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [busStopCoords, setBusStopCoords] = useState([]);
  const [focusTarget, setFocusTarget] = useState(null);
  const [focusTick, setFocusTick] = useState(0);

  const { coords: mockCoords, center: mockCenter } = useMemo(
    () => buildMockRoute(service),
    [service]
  );

  // Google Maps style transit stop nodes
  const getBusStopIcon = useMemo(() => {
    return (variant) => {
      if (variant === 'current') {
        return L.divIcon({
          html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:28px;height:28px;">
            <span style="position:absolute;inset:-4px;border-radius:50%;background:rgba(234,67,53,0.22);"></span>
            <span style="position:relative;width:18px;height:18px;border-radius:50%;background:#ea4335;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(234,67,53,0.5);"></span>
          </div>`,
          className: '',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
      }

      if (variant === 'start') {
        return L.divIcon({
          html: `<div style="width:14px;height:14px;border-radius:50%;background:#ffffff;border:3.5px solid #3c4043;box-shadow:0 1px 4px rgba(60,64,67,0.35);"></div>`,
          className: '',
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
      }

      if (variant === 'end') {
        return L.divIcon({
          html: `<div style="width:16px;height:16px;border-radius:50%;background:#ea4335;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(234,67,53,0.4);"></div>`,
          className: '',
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
      }

      if (variant === 'past') {
        return L.divIcon({
          html: `<div style="width:8px;height:8px;border-radius:50%;background:#ffffff;border:2px solid #8ab4f8;box-shadow:0 1px 2px rgba(26,115,232,0.18);"></div>`,
          className: '',
          iconSize: [8, 8],
          iconAnchor: [4, 4],
        });
      }

      // Upcoming stop node (classic Google Maps white dot with Google Blue ring)
      return L.divIcon({
        html: `<div style="width:10px;height:10px;border-radius:50%;background:#ffffff;border:2.5px solid #1a73e8;box-shadow:0 1px 3px rgba(26,115,232,0.3);"></div>`,
        className: '',
        iconSize: [10, 10],
        iconAnchor: [5, 5],
      });
    };
  }, []);

  // Classic Google Maps blue location dot with soft accuracy halo
  const userLocationIcon = useMemo(
    () =>
      L.divIcon({
        html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:26px;height:26px;">
          <span style="position:absolute;inset:-4px;border-radius:50%;background:rgba(66,133,244,0.22);"></span>
          <span style="position:relative;width:14px;height:14px;border-radius:50%;background:#4285f4;border:2.5px solid #ffffff;box-shadow:0 1px 5px rgba(66,133,244,0.55);"></span>
        </div>`,
        className: '',
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      }),
    []
  );

  const getLoadMeta = (load) => {
    switch (load) {
      case 'low':
        return {
          pill: 'bg-emerald-50 text-emerald-800 border-emerald-200/90',
          dot: 'bg-emerald-500',
          hex: '#10b981',
          tooltipClass: 'gmaps-bus-tooltip gmaps-bus-tooltip-low',
          label: t('seats'),
        };
      case 'medium':
        return {
          pill: 'bg-amber-50 text-amber-800 border-amber-200/90',
          dot: 'bg-amber-500',
          hex: '#d97706',
          tooltipClass: 'gmaps-bus-tooltip gmaps-bus-tooltip-medium',
          label: t('standing'),
        };
      case 'high':
        return {
          pill: 'bg-rose-50 text-rose-800 border-rose-200/90',
          dot: 'bg-rose-500',
          hex: '#e11d48',
          tooltipClass: 'gmaps-bus-tooltip gmaps-bus-tooltip-high',
          label: t('crowded'),
        };
      default:
        return {
          pill: 'bg-slate-100 text-slate-600 border-slate-200',
          dot: 'bg-slate-400',
          hex: '#1a73e8',
          tooltipClass: 'gmaps-bus-tooltip',
          label: t('live'),
        };
    }
  };

  const firstBusLoad = getLoadMeta(service.load?.[0]);

  // Google Maps style live transit bus icon tinted by current bus load
  const BusLocationIcon = useMemo(
    () =>
      L.divIcon({
        html: `
          <div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:18px;background:${firstBusLoad.hex};border:3px solid #ffffff;box-shadow:0 3px 10px rgba(15,23,42,0.35);">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 17h2l-1-5V6a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v6l-1 5h2"/>
              <path d="M7 17v2a2 2 0 1 0 4 0v-2"/>
              <path d="M13 17v2a2 2 0 1 0 4 0v-2"/>
              <path d="M5 12h14"/>
            </svg>
          </div>
        `,
        className: '',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      }),
    [firstBusLoad.hex]
  );

  useEffect(() => {
    if (!API_URL || !service || !service.ServiceNo) return;

    let cancelled = false;
    const fetchRoute = async () => {
      try {
        setRouteLoading(true);
        const response = await fetch(`${API_URL}/api/fetch_all_services_routes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            serviceNo: service.ServiceNo,
            direction: service.Direction || direction,
          }),
        });

        const data = await response.json();
        if (cancelled) return;

        if (!Array.isArray(data)) {
          setRouteCoords(null);
          return;
        }

        const matched = data.find((item) => {
          if (!item.ServiceNo) return false;
          const sameService = String(item.ServiceNo) === String(service.ServiceNo);
          if (!direction) return sameService;
          return sameService && String(item.Direction) === String(direction);
        });

        if (!matched || !matched.Coordinates) {
          setRouteCoords(null);
          setBusStopCoords([]);
          return;
        }

        let parsed;
        try {
          parsed = JSON.parse(matched.Coordinates);
        } catch (err) {
          console.error('Failed to parse route Coordinates JSON:', err);
          setRouteCoords(null);
          return;
        }

        if (!Array.isArray(parsed) || parsed.length === 0) {
          setRouteCoords(null);
          setBusStopCoords([]);
          return;
        }

        setRouteCoords(parsed);

        if (Array.isArray(matched.BusStopCoordinates)) {
          const stops = matched.BusStopCoordinates.map((pair) => {
            if (!Array.isArray(pair) || pair.length < 2) return null;
            const lat = parseFloat(pair[0]);
            const lng = parseFloat(pair[1]);
            if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
            return [lat, lng];
          }).filter(Boolean);
          setBusStopCoords(stops);
        } else {
          setBusStopCoords([]);
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Error fetching service route:', error);
          setRouteCoords(null);
        }
      } finally {
        if (!cancelled) setRouteLoading(false);
      }
    };

    fetchRoute();
    return () => {
      cancelled = true;
    };
  }, [service, direction]);

  const hasRoute = Array.isArray(routeCoords) && routeCoords.length > 0;
  const polylineCoords = hasRoute ? routeCoords : mockCoords;

  const currentStopIndex = useMemo(() => {
    if (!service || !busStopCoords.length) return null;
    const lat = parseFloat(service.Latitude);
    const lng = parseFloat(service.Longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

    let bestIndex = null;
    let bestDist = Infinity;
    busStopCoords.forEach((coord, index) => {
      if (!Array.isArray(coord) || coord.length < 2) return;
      const dLat = coord[0] - lat;
      const dLng = coord[1] - lng;
      const distSq = dLat * dLat + dLng * dLng;
      if (distSq < bestDist) {
        bestDist = distSq;
        bestIndex = index;
      }
    });

    return bestIndex;
  }, [service, busStopCoords]);

  // Split polyline monotonically along stops 0..currentStopIndex so lines before
  // the bus stop of interest are greyed out without jumping across loop/return legs.
  const { passedCoords, upcomingCoords } = useMemo(() => {
    const isFlatPointList =
      Array.isArray(polylineCoords) &&
      polylineCoords.length >= 2 &&
      Array.isArray(polylineCoords[0]) &&
      typeof polylineCoords[0][0] === 'number';

    if (
      !isFlatPointList ||
      currentStopIndex == null ||
      currentStopIndex <= 0 ||
      !busStopCoords.length
    ) {
      return { passedCoords: [], upcomingCoords: polylineCoords };
    }

    const distSq = (a, b) => {
      const dLat = a[0] - b[0];
      const dLng = a[1] - b[1];
      return dLat * dLat + dLng * dLng;
    };

    const totalPts = polylineCoords.length;
    const totalStops = busStopCoords.length;
    const firstStop = busStopCoords[0];
    const lastStop = busStopCoords[totalStops - 1];
    const forwardScore =
      distSq(firstStop, polylineCoords[0]) + distSq(lastStop, polylineCoords[totalPts - 1]);
    const reverseScore =
      distSq(firstStop, polylineCoords[totalPts - 1]) + distSq(lastStop, polylineCoords[0]);
    const orderedLine =
      reverseScore < forwardScore ? [...polylineCoords].reverse() : polylineCoords;

    let cursor = 0;
    const avgPtsPerStop = Math.max(12, Math.ceil((totalPts / Math.max(1, totalStops)) * 4));

    for (let s = 0; s <= currentStopIndex; s++) {
      const stop = busStopCoords[s];
      if (!Array.isArray(stop) || stop.length < 2) continue;

      const searchEnd =
        s === 0
          ? Math.min(totalPts - 1, Math.max(avgPtsPerStop, Math.floor(totalPts * 0.25)))
          : Math.min(totalPts - 1, cursor + avgPtsPerStop);

      let bestIdx = cursor;
      let bestDist = Infinity;
      for (let i = cursor; i <= searchEnd; i++) {
        const pt = orderedLine[i];
        if (!Array.isArray(pt) || pt.length < 2) continue;
        const d = distSq(pt, stop);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      cursor = bestIdx;
    }

    if (cursor <= 0) {
      return { passedCoords: [], upcomingCoords: orderedLine };
    }

    return {
      passedCoords: orderedLine.slice(0, cursor + 1),
      upcomingCoords: orderedLine.slice(cursor),
    };
  }, [polylineCoords, busStopCoords, currentStopIndex]);

  const liveBusCoord = useMemo(() => {
    if (Array.isArray(service.location) && Array.isArray(service.location[0])) {
      const [bLat, bLng] = service.location[0];
      if (!Number.isNaN(bLat) && !Number.isNaN(bLng) && (bLat !== 0 || bLng !== 0)) {
        return [bLat, bLng];
      }
    }
    return null;
  }, [service]);

  const currentStopCoord = useMemo(() => {
    if (currentStopIndex != null && busStopCoords[currentStopIndex]) {
      return busStopCoords[currentStopIndex];
    }
    const lat = parseFloat(service.Latitude);
    const lng = parseFloat(service.Longitude);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) return [lat, lng];
    return null;
  }, [currentStopIndex, busStopCoords, service]);

  const mapCenter =
    currentStopCoord ||
    (userLocation ? [userLocation.latitude, userLocation.longitude] : mockCenter);

  const initialBounds = useMemo(() => {
    if (!hasRoute) return null;
    return polylineCoords;
  }, [hasRoute, polylineCoords]);

  const triggerFocus = useCallback((target) => {
    setFocusTarget(target);
    setFocusTick((t) => t + 1);
  }, []);

  const formatArrival = (time) => {
    if (time === 0) return t('arriving');
    if (time === 1) return `1 ${t('minShort')}`;
    if (time == null) return t('live');
    return `${time} ${t('minShort')}`;
  };

  const isLoop =
    service.Start_Desc &&
    service.Dest_Desc &&
    service.Start_Desc === service.Dest_Desc;

  const remainingStops =
    currentStopIndex != null && busStopCoords.length > 0
      ? busStopCoords.length - 1 - currentStopIndex
      : busStopCoords.length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-40 bg-[#e8eaed]"
    >
      <MapContainer
        center={mapCenter}
        zoom={15}
        zoomControl={false}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a> contributors"
        />

        <MapViewController
          bounds={initialBounds}
          focusTarget={focusTarget}
          focusTick={focusTick}
        />

        {/* Route lines before the bus stop of interest (Google Maps light blue) */}
        {passedCoords.length >= 2 && (
          <>
            <Polyline
              positions={passedCoords}
              pathOptions={{
                color: '#8ab4f8',
                weight: 6.5,
                opacity: 0.7,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            <Polyline
              positions={passedCoords}
              pathOptions={{
                color: '#aecbfa',
                weight: 4,
                opacity: 0.95,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          </>
        )}

        {/* Route lines from the bus stop of interest onward (Google Maps Blue with halo + border) */}
        {upcomingCoords.length >= 2 && (
          <>
            <Polyline
              positions={upcomingCoords}
              pathOptions={{
                color: '#ffffff',
                weight: 10,
                opacity: 0.85,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            <Polyline
              positions={upcomingCoords}
              pathOptions={{
                color: '#1557b0',
                weight: 7,
                opacity: 0.95,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            <Polyline
              positions={upcomingCoords}
              pathOptions={{
                color: '#1a73e8',
                weight: 4.5,
                opacity: 1,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          </>
        )}

        {/* Stop Nodes along the route */}
        {busStopCoords.map((coord, index) => {
          const lastIndex = busStopCoords.length - 1;
          const isCurrent = currentStopIndex === index;

          let variant = 'default';
          if (currentStopIndex != null && index < currentStopIndex) {
            variant = index === 0 ? 'start' : 'past';
          } else {
            if (index === 0) variant = 'start';
            if (index === lastIndex) variant = 'end';
            if (isCurrent) variant = 'current';
          }

          return (
            <Marker key={`stop-${index}`} position={coord} icon={getBusStopIcon(variant)}>
              {index === 0 && (
                <Tooltip permanent direction="top" offset={[0, -10]} className="gmaps-tooltip">
                  {t('start')}
                </Tooltip>
              )}
              {index === lastIndex && (
                <Tooltip permanent direction="top" offset={[0, -10]} className="gmaps-tooltip">
                  {t('end')}
                </Tooltip>
              )}
              {isCurrent && service.BusStopDesc && (
                <Tooltip permanent direction="bottom" offset={[0, 14]} className="gmaps-tooltip">
                  {service.BusStopDesc} ({service.BusStopCode})
                </Tooltip>
              )}
            </Marker>
          );
        })}

        {/* User GPS Location */}
        {userLocation && (
          <Marker
            position={[userLocation.latitude, userLocation.longitude]}
            icon={userLocationIcon}
          >
            <Tooltip direction="bottom" offset={[0, 12]} className="gmaps-tooltip">
              {t('youAreHere')}
            </Tooltip>
          </Marker>
        )}

        {/* Live Bus Location */}
        {liveBusCoord && (
          <Marker position={liveBusCoord} icon={BusLocationIcon} zIndexOffset={500}>
            <Tooltip
              permanent
              direction="top"
              offset={[0, -20]}
              className={firstBusLoad.tooltipClass}
            >
              {t('busPrefix', { no: service.ServiceNo })} · {formatArrival(service.arrivals?.[0])}
            </Tooltip>
          </Marker>
        )}
      </MapContainer>

      {/* Google Maps-style Floating Top Pill Bar + Stop Service Switcher */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={BEUI_SPRING}
        className="absolute top-3.5 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-xl z-[1000] space-y-2 pointer-events-auto"
      >
        <div className="bg-white rounded-full shadow-[0_2px_12px_rgba(60,64,67,0.2)] border border-slate-200/70 pl-2 pr-3 py-1.5 flex items-center gap-2.5">
          <TactileButton
            onClick={onBack}
            className="w-9 h-9 rounded-full hover:bg-slate-100 text-[#3c4043] flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer"
            aria-label="Back to route stops"
            title="Back to route stops"
          >
            <ArrowLeft className="w-5 h-5" />
          </TactileButton>

          <div className="bg-[#1a73e8] text-white min-w-[2.75rem] h-8 px-2.5 rounded-full flex items-center justify-center flex-shrink-0 shadow-xs">
            <span className="text-xs font-bold tracking-tight tabular-nums">
              {service.ServiceNo}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            {service.BusStopDesc && (
              <div className="text-sm font-semibold text-[#202124] truncate leading-tight">
                {service.BusStopDesc}
              </div>
            )}
            {(service.Start_Desc || service.Dest_Desc) && (
              <div className="text-[11px] text-[#5f6368] flex items-center gap-1 truncate mt-0.5">
                {isLoop ? (
                  <>
                    <Repeat className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">{service.Start_Desc}</span>
                  </>
                ) : (
                  <>
                    {service.Start_Desc && <span className="truncate">{service.Start_Desc}</span>}
                    {service.Start_Desc && service.Dest_Desc && (
                      <ArrowRight className="w-3 h-3 flex-shrink-0" />
                    )}
                    {service.Dest_Desc && (
                      <span className="truncate">
                        {!service.Start_Desc ? `To ${service.Dest_Desc}` : service.Dest_Desc}
                      </span>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {routeLoading ? (
            <Loader className="w-4 h-4 text-[#1a73e8] animate-spin flex-shrink-0 mr-1" />
          ) : (
            onBackToArrivals && (
              <TactileButton
                onClick={onBackToArrivals}
                className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-[#3c4043] text-[11px] font-semibold transition-colors flex-shrink-0 cursor-pointer"
                title={t('allServices')}
              >
                {t('allServices')}
              </TactileButton>
            )
          )}
        </div>

        {/* Horizontal Bus Stop Service Switcher */}
        {availableServices.length > 1 && onSelectService && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-1 py-0.5">
            {availableServices.map((bus, idx) => {
              const isActive = String(bus.number) === String(service.ServiceNo);
              return (
                <TactileButton
                  key={`${bus.number}-${idx}`}
                  onClick={() => onSelectService(bus)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold tabular-nums transition-colors flex-shrink-0 cursor-pointer shadow-[0_1px_5px_rgba(60,64,67,0.18)] border ${
                    isActive
                      ? 'bg-[#1a73e8] text-white border-[#1a73e8]'
                      : 'bg-white/95 text-[#3c4043] border-slate-200/80 hover:bg-white'
                  }`}
                >
                  {bus.number}
                </TactileButton>
              );
            })}
          </div>
        )}
      </motion.div>

      {/* Google Maps-style Circular Right Controls */}
      <motion.div
        initial={{ opacity: 0, x: 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={BEUI_SPRING}
        className="absolute right-3.5 bottom-24 z-[1000] flex flex-col gap-2.5"
      >
        {/* Zoom Pill */}
        <div className="bg-white rounded-full shadow-[0_2px_8px_rgba(60,64,67,0.22)] border border-slate-200/70 flex flex-col overflow-hidden">
          <TactileButton
            onClick={() => triggerFocus({ type: 'zoomIn' })}
            className="w-10 h-10 hover:bg-slate-100 text-[#3c4043] flex items-center justify-center cursor-pointer"
            aria-label="Zoom in"
            title="Zoom in"
          >
            <Plus className="w-4 h-4" />
          </TactileButton>
          <div className="h-px bg-slate-200 mx-2" />
          <TactileButton
            onClick={() => triggerFocus({ type: 'zoomOut' })}
            className="w-10 h-10 hover:bg-slate-100 text-[#3c4043] flex items-center justify-center cursor-pointer"
            aria-label="Zoom out"
            title="Zoom out"
          >
            <Minus className="w-4 h-4" />
          </TactileButton>
        </div>

        {/* Fit Route */}
        <TactileButton
          onClick={() => triggerFocus({ type: 'bounds', coords: polylineCoords })}
          className="w-10 h-10 rounded-full bg-white shadow-[0_2px_8px_rgba(60,64,67,0.22)] border border-slate-200/70 text-[#3c4043] hover:text-[#202124] flex items-center justify-center cursor-pointer"
          aria-label="Fit entire route"
          title="Fit entire route"
        >
          <Maximize2 className="w-4 h-4" />
        </TactileButton>

        {/* Focus Live Bus */}
        {liveBusCoord && (
          <TactileButton
            onClick={() => triggerFocus({ type: 'point', coord: liveBusCoord })}
            className="w-10 h-10 rounded-full bg-[#1a73e8] text-white shadow-[0_2px_10px_rgba(26,115,232,0.4)] hover:bg-[#1557b0] flex items-center justify-center cursor-pointer"
            aria-label="Focus live bus"
            title="Focus live bus"
          >
            <Bus className="w-4 h-4" />
          </TactileButton>
        )}

        {/* Center on Stop / Location */}
        {(currentStopCoord || userLocation) && (
          <TactileButton
            onClick={() =>
              triggerFocus({
                type: 'point',
                coord: currentStopCoord || [userLocation.latitude, userLocation.longitude],
              })
            }
            className="w-10 h-10 rounded-full bg-white shadow-[0_2px_8px_rgba(60,64,67,0.22)] border border-slate-200/70 text-[#1a73e8] hover:bg-blue-50 flex items-center justify-center cursor-pointer"
            aria-label="Center on stop"
            title="Center on stop"
          >
            <Crosshair className="w-4 h-4" />
          </TactileButton>
        )}
      </motion.div>

      {/* Google Maps-style Bottom Transit Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={BEUI_SPRING}
        className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-xl z-[1000]"
      >
        <div className="bg-white rounded-2xl shadow-[0_4px_16px_rgba(60,64,67,0.2)] border border-slate-200/70 px-4 py-3 space-y-2">
          {/* Next Bus Timings (color-coded by bus load) + Stops Ahead */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {Array.isArray(service.arrivals) &&
                service.arrivals.slice(0, 3).map((time, idx) => {
                  if (time == null) return null;
                  const meta = getLoadMeta(service.load?.[idx]);
                  return (
                    <span
                      key={idx}
                      title={meta.label}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold tabular-nums ${meta.pill} ${
                        idx > 0 ? 'opacity-85' : ''
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${meta.dot} ${
                          idx === 0 ? 'animate-pulse' : ''
                        }`}
                      />
                      {formatArrival(time)}
                    </span>
                  );
                })}
            </div>

            {remainingStops > 0 && (
              <span className="text-xs font-medium text-[#5f6368] tabular-nums">
                {currentStopIndex != null
                  ? remainingStops === 1
                    ? t('oneStopAhead')
                    : t('stopsAhead', { count: remainingStops })
                  : t('countStops', { count: remainingStops })}
              </span>
            )}
          </div>

          {/* Compact Route & Load Key */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100 text-[11px] font-medium text-[#5f6368]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-1 rounded-full bg-[#1a73e8]" />
                {t('route')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-1 rounded-full bg-[#aecbfa] ring-1 ring-[#8ab4f8]" />
                {t('passed')}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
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
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

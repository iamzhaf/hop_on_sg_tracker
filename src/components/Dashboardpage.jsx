import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { RefreshCw, ArrowLeft, Bus, AlertCircle, Loader, Map as MapIcon, ChevronRight, Coffee, X, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import RouteMap from './RouteMap';
import BusLocationMap from './BusLocationMap';
import { BEUI_SNAPPY, BEUI_SPRING } from './beui/motionConfig';
import {
  AnimatedArrivalValue,
  DismissibleBanner,
  StaggerContainer,
  StaggerItem,
  TactileButton,
} from './beui/MotionPrimitives';
import {
  getFavStops,
  getFavServices,
  isFavStop,
  isFavService,
  toggleFavStop,
  toggleFavService,
} from '../utils/favorites';

const API_URL = import.meta.env.VITE_BACKEND_API_URL;
const AUTO_REFRESH_MS = 15000;

const SingleDeckBus = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M4 7c0-1.1.9-2 2-2h12c1.1 0 2 .9 2 2v8c0 1.1-.9 2-2 2H6c-1.1 0-2-.9-2-2V7z" />
    <rect x="5" y="8" width="4" height="4" rx="0.5" fill="white" opacity="0.35" />
    <rect x="10" y="8" width="4" height="4" rx="0.5" fill="white" opacity="0.35" />
    <rect x="15" y="8" width="4" height="4" rx="0.5" fill="white" opacity="0.35" />
    <circle cx="7" cy="18" r="1.5" />
    <circle cx="17" cy="18" r="1.5" />
  </svg>
);

const DoubleDeckBus = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M4 3c0-0.5.4-1 1-1h14c.6 0 1 .5 1 1v5H4V3z" />
    <rect x="5" y="3.5" width="3" height="2.5" rx="0.3" fill="white" opacity="0.35" />
    <rect x="9" y="3.5" width="3" height="2.5" rx="0.3" fill="white" opacity="0.35" />
    <rect x="13" y="3.5" width="3" height="2.5" rx="0.3" fill="white" opacity="0.35" />
    <rect x="17" y="3.5" width="2" height="2.5" rx="0.3" fill="white" opacity="0.35" />
    <path d="M4 8c0-0.5.4-1 1-1h14c.6 0 1 .5 1 1v7c0 1.1-.9 2-2 2H6c-1.1 0-2-.9-2-2V8z" />
    <rect x="5" y="9" width="4" height="4" rx="0.5" fill="white" opacity="0.35" />
    <rect x="10" y="9" width="4" height="4" rx="0.5" fill="white" opacity="0.35" />
    <rect x="15" y="9" width="4" height="4" rx="0.5" fill="white" opacity="0.35" />
    <circle cx="7" cy="18.5" r="1.5" />
    <circle cx="17" cy="18.5" r="1.5" />
  </svg>
);

const BendyBus = ({ className = 'w-5 h-4' }) => (
  <svg viewBox="0 0 30 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M2 8c0-1.1.9-2 2-2h9v11H4c-1.1 0-2-.9-2-2V8z" />
    <rect x="13.5" y="7" width="3" height="9" rx="0.5" opacity="0.6" />
    <path d="M17 6h9c1.1 0 2 .9 2 2v7c0 1.1-.9 2-2 2h-9V6z" />
    <rect x="4" y="8.5" width="3.5" height="3.5" rx="0.4" fill="white" opacity="0.35" />
    <rect x="8.5" y="8.5" width="3.5" height="3.5" rx="0.4" fill="white" opacity="0.35" />
    <rect x="18.5" y="8.5" width="3.5" height="3.5" rx="0.4" fill="white" opacity="0.35" />
    <rect x="23" y="8.5" width="3.5" height="3.5" rx="0.4" fill="white" opacity="0.35" />
    <circle cx="6.5" cy="18.5" r="1.5" />
    <circle cx="15" cy="18.5" r="1.5" />
    <circle cx="24" cy="18.5" r="1.5" />
  </svg>
);

const CrowdBars = ({ load, label }) => {
  const level = load === 'low' ? 1 : load === 'medium' ? 2 : load === 'high' ? 3 : 0;
  const activeColor =
    load === 'low'
      ? 'bg-emerald-500'
      : load === 'medium'
      ? 'bg-amber-500'
      : load === 'high'
      ? 'bg-rose-500'
      : 'bg-slate-300';
  const inactiveColor =
    load === 'low'
      ? 'bg-emerald-200/80'
      : load === 'medium'
      ? 'bg-amber-200/80'
      : load === 'high'
      ? 'bg-rose-200/80'
      : 'bg-slate-200';

  return (
    <span
      className="inline-flex items-end gap-[2px] h-3.5 flex-shrink-0"
      title={label}
      aria-label={label}
      role="img"
    >
      <span className={`w-[3.5px] h-1.5 rounded-full ${level >= 1 ? activeColor : inactiveColor}`} />
      <span className={`w-[3.5px] h-2.5 rounded-full ${level >= 2 ? activeColor : inactiveColor}`} />
      <span className={`w-[3.5px] h-3.5 rounded-full ${level >= 3 ? activeColor : inactiveColor}`} />
    </span>
  );
};

export default function DashboardPage() {
  const { busStopCode, description, lat, long } = useParams();
  const navigate = useNavigate();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedBus, setSelectedBus] = useState(null);
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDirection, setSelectedDirection] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [allServicesLocation, setAllServicesLocation] = useState(null);
  const [favStops, setFavStops] = useState(() => getFavStops());
  const [favServices, setFavServices] = useState(() => getFavServices());
  const [showSupportBanner, setShowSupportBanner] = useState(() => {
    return localStorage.getItem('hideSupportBanner') !== 'true';
  });

  const handleDismissSupport = (e) => {
    e.stopPropagation();
    setShowSupportBanner(false);
    localStorage.setItem('hideSupportBanner', 'true');
  };

  const busStopName = (description || '')
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  const isCurrentStopStarred = isFavStop(busStopCode, favStops);

  const handleToggleCurrentStopFav = () => {
    setFavStops(
      toggleFavStop({
        code: busStopCode,
        name: busStopName,
        road: '',
        latitude: parseFloat(lat),
        longitude: parseFloat(long),
      })
    );
  };

  const handleToggleServiceFav = (e, bus) => {
    e.stopPropagation();
    setFavServices(
      toggleFavService({
        busStopCode,
        busStopName,
        description,
        lat,
        long,
        serviceNo: bus.number,
        destination: bus.destination,
      })
    );
  };

  const orderedBuses = useMemo(() => {
    return [...buses].sort((a, b) => {
      const aFav = isFavService(busStopCode, a.number, favServices) ? 0 : 1;
      const bFav = isFavService(busStopCode, b.number, favServices) ? 0 : 1;
      return aFav - bFav;
    });
  }, [buses, busStopCode, favServices]);

  const handleServiceClick = (service) => {
    setSelectedService({
      ServiceNo: service.number,
      Direction: service.route_direction,
      location: service.location,
      arrivals: service.arrivals,
      Dest_Desc: service.destination,
      BusStopDesc: busStopName,
      BusStopCode: busStopCode,
      Latitude: lat,
      Longitude: long,
    });
    setSelectedDirection(service.route_direction);
  };

  const handleAllServices = (busList) => {
    const services = busList.map((service) => service.number);
    const locations = busList.map((service) => service.location[0]);
    const arrivals = busList.map((service) => service.arrivals[0]);
    setAllServicesLocation({ serviceno: services, location: locations, arrivals });
  };

  const loadBusArrivals = useCallback(
    async ({ background = false } = {}) => {
      try {
        if (!background) {
          setLoading(true);
        }

        const response = await fetch(`${API_URL}/api/fetch_bus_arrivals`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ busStopCode }),
        });

        const data = await response.json();

        if (!data.buses || data.buses.length === 0) {
          setBuses([]);
          setError('No buses currently serving this stop.');
        } else {
          setBuses(data.buses);
          setLastUpdated(new Date());
          setError(null);
        }
      } catch (err) {
        console.error('Error fetching bus arrivals:', err);
        setError(err.message || 'Failed to load bus arrivals. Please try again.');
      } finally {
        if (!background) {
          setLoading(false);
        }
      }
    },
    [busStopCode]
  );

  const getLocation = useCallback(() => {
    const fallback = { latitude: 1.3048, longitude: 103.8318 };
    if (!navigator.geolocation) {
      setUserLocation(fallback);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      () => {
        setUserLocation(fallback);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  useEffect(() => {
    loadBusArrivals({ background: false });
    getLocation();
  }, [loadBusArrivals, getLocation]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!loading && !error) {
        loadBusArrivals({ background: true });
      }
    }, AUTO_REFRESH_MS);

    return () => clearInterval(interval);
  }, [loading, error, loadBusArrivals]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadBusArrivals({ background: buses.length > 0 });
    setTimeout(() => setIsRefreshing(false), 400);
  };

  const getOperatorName = (op) => {
    const names = { SBST: 'SBS Transit', SMRT: 'SMRT', TTS: 'Tower Transit', GAS: 'Go-Ahead' };
    return names[op] || op;
  };

  const getServiceCategory = (number) => {
    const n = String(number || '');
    if (/e$/.test(n)) return 'Express';
    if (/^NR/i.test(n) || /N$/.test(n)) return 'Night';
    return null;
  };

  const getLoadStyle = (load) => {
    switch (load) {
      case 'low':
        return {
          card: 'bg-emerald-50/80 border-emerald-200/80',
          dot: 'bg-emerald-500',
          text: 'text-emerald-700',
          label: 'Seats',
        };
      case 'medium':
        return {
          card: 'bg-amber-50/80 border-amber-200/80',
          dot: 'bg-amber-500',
          text: 'text-amber-700',
          label: 'Standing',
        };
      case 'high':
        return {
          card: 'bg-rose-50/80 border-rose-200/80',
          dot: 'bg-rose-500',
          text: 'text-rose-700',
          label: 'Limited',
        };
      default:
        return {
          card: 'bg-slate-50 border-slate-200/70',
          dot: 'bg-slate-300',
          text: 'text-slate-400',
          label: '—',
        };
    }
  };

  if (loading && buses.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={BEUI_SPRING}
          className="text-center"
        >
          <Loader className="w-6 h-6 text-slate-500 animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-800">Loading arrivals…</p>
        </motion.div>
      </div>
    );
  }

  if (error && buses.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={BEUI_SPRING}
          className="bg-white rounded-2xl border border-slate-200 p-6 text-center max-w-sm w-full"
        >
          <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-6 h-6 text-red-500" />
          </div>
          <h2 className="text-base font-semibold text-slate-900 mb-1">No arrivals available</h2>
          <p className="text-slate-500 text-sm mb-5">{error}</p>
          <div className="space-y-2.5">
            <TactileButton
              onClick={handleRefresh}
              className="w-full px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Try Again
            </TactileButton>
            <TactileButton
              onClick={() => navigate('/')}
              className="w-full px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Back to Stops
            </TactileButton>
          </div>
        </motion.div>
      </div>
    );
  }

  if (selectedService) {
    return (
      <RouteMap
        service={selectedService}
        direction={selectedDirection}
        userLocation={userLocation}
        availableServices={buses}
        onSelectService={(bus) => {
          setSelectedBus(bus);
          handleServiceClick(bus);
        }}
        onBack={() => setSelectedService(null)}
        onBackToArrivals={() => {
          setSelectedService(null);
          setSelectedBus(null);
        }}
      />
    );
  }

  if (allServicesLocation) {
    return (
      <BusLocationMap
        services={allServicesLocation}
        userLocation={userLocation}
        stoplocation={{ latitude: lat, longitude: long }}
        busstopdetails={{ busStopCode, description }}
        onBack={() => setAllServicesLocation(null)}
      />
    );
  }

  // Bus Route Node Graph View
  if (selectedBus) {
    const firstArrival = selectedBus.arrivals?.[0];
    const arrivalLabel =
      firstArrival === 0
        ? 'Arriving'
        : firstArrival === 1
        ? '1 min'
        : firstArrival != null
        ? `${firstArrival} mins`
        : 'N/A';

    const routeStops = selectedBus.route || [];
    const currentIdx = routeStops.findIndex((s) => s.status === 'current');
    const remainingStops = currentIdx >= 0 ? routeStops.length - 1 - currentIdx : routeStops.length;

    const scrollToCurrentStop = () => {
      const el = document.getElementById('current-route-stop');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    return (
      <motion.div
        initial={{ opacity: 0, x: 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={BEUI_SPRING}
        className="min-h-screen w-full bg-slate-50 text-slate-900"
      >
        <div className="max-w-xl mx-auto px-4 py-5 sm:py-8">
          {/* Compact Sticky Header */}
          <div className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-sm pb-3 pt-1">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1.5 min-w-0">
                <TactileButton
                  onClick={() => navigate('/')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex-shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Stops</span>
                </TactileButton>
                <span className="text-slate-300 text-xs">/</span>
                <TactileButton
                  onClick={() => setSelectedBus(null)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer truncate max-w-[160px] sm:max-w-[220px]"
                  title="Back to all services at this stop"
                >
                  <span className="truncate">{busStopName}</span>
                </TactileButton>
              </div>

              <TactileButton
                onClick={() => handleServiceClick(selectedBus)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer flex-shrink-0"
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Route Map</span>
              </TactileButton>
            </div>

            {/* Quick Service Switcher for this Bus Stop */}
            {buses.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5">
                {buses.map((bus, idx) => {
                  const isActive = String(bus.number) === String(selectedBus.number);
                  return (
                    <TactileButton
                      key={`${bus.number}-${idx}`}
                      onClick={() => setSelectedBus(bus)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold tabular-nums transition-colors flex-shrink-0 cursor-pointer border ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {bus.number}
                    </TactileButton>
                  );
                })}
              </div>
            )}

            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={BEUI_SPRING}
              className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="bg-slate-900 text-white min-w-[3.25rem] h-11 px-2.5 rounded-xl flex items-center justify-center flex-shrink-0">
                  <span className="text-lg font-bold tracking-tight tabular-nums">
                    {selectedBus.number}
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    To {selectedBus.destination}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                    {selectedBus.operator && <span>{getOperatorName(selectedBus.operator)}</span>}
                    {selectedBus.type?.[0] && (
                      <>
                        <span className="text-slate-300">·</span>
                        <span>{selectedBus.type[0]}</span>
                      </>
                    )}
                    {(Array.isArray(selectedBus.feature) ? selectedBus.feature[0] : selectedBus.feature) === 'WAB' && (
                      <>
                        <span className="text-slate-300">·</span>
                        <span title="Wheelchair accessible">♿</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-right flex-shrink-0 tabular-nums">
                <div className="text-[11px] text-slate-400 font-medium">Next bus</div>
                <div className="text-base font-bold text-slate-900">{arrivalLabel}</div>
              </div>
            </motion.div>
          </div>

          {/* Transit Node Graph */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Route Stops
                </h3>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full tabular-nums">
                  {currentIdx >= 0
                    ? `${remainingStops} ${remainingStops === 1 ? 'stop' : 'stops'} ahead`
                    : `${routeStops.length} stops`}
                </span>
              </div>

              {currentIdx > 2 && (
                <TactileButton
                  onClick={scrollToCurrentStop}
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                >
                  My stop
                </TactileButton>
              )}
            </div>

            <StaggerContainer>
              {routeStops.map((stop, index) => {
                const isFirst = index === 0;
                const isLast = index === routeStops.length - 1;
                const isCurrent = stop.status === 'current';
                const isPast = currentIdx >= 0 && index < currentIdx;
                const stopsAway = currentIdx >= 0 && index > currentIdx ? index - currentIdx : null;

                const topEdgeIsPast = currentIdx >= 0 && index <= currentIdx;
                const bottomEdgeIsPast = currentIdx >= 0 && index < currentIdx;

                return (
                  <StaggerItem key={index}>
                    <div
                      id={isCurrent ? 'current-route-stop' : undefined}
                      className={`relative flex items-stretch gap-3.5 transition-colors ${
                        isCurrent
                          ? 'bg-emerald-50/80 border border-emerald-200/80 rounded-2xl px-3 -mx-3 my-1'
                          : isPast
                          ? 'opacity-60'
                          : ''
                      }`}
                    >
                      {/* Node + Route Line Column */}
                      <div className="relative flex flex-col items-center w-6 flex-shrink-0">
                        {/* Top route segment */}
                        {!isFirst ? (
                          <div
                            className={`w-[3px] flex-1 min-h-[14px] ${
                              topEdgeIsPast
                                ? 'border-l-2 border-dashed border-slate-300 w-0'
                                : 'bg-emerald-500'
                            }`}
                          />
                        ) : (
                          <div className="flex-1 min-h-[14px]" />
                        )}

                        {/* Stop Node */}
                        <div className="relative z-10 flex items-center justify-center my-0.5">
                          {isCurrent && (
                            <span className="absolute w-7 h-7 rounded-full bg-emerald-400/35 animate-ping" />
                          )}
                          {isCurrent ? (
                            <div className="relative w-5 h-5 rounded-full bg-emerald-500 border-[3px] border-white shadow-sm ring-2 ring-emerald-500 flex items-center justify-center">
                              <span className="w-1.5 h-1.5 bg-white rounded-full" />
                            </div>
                          ) : isFirst ? (
                            <div
                              className={`w-4 h-4 rounded-md border-2 flex items-center justify-center ${
                                isPast
                                  ? 'bg-slate-400 border-slate-400'
                                  : 'bg-slate-900 border-slate-900'
                              }`}
                            >
                              <span className="w-1.5 h-1.5 bg-white rounded-xs" />
                            </div>
                          ) : isLast ? (
                            <div className="w-4 h-4 rounded-md bg-rose-500 border-2 border-rose-500 flex items-center justify-center">
                              <span className="w-1.5 h-1.5 bg-white rounded-xs" />
                            </div>
                          ) : isPast ? (
                            <div className="w-3 h-3 rounded-full bg-white border-2 border-slate-300" />
                          ) : (
                            <div className="w-3.5 h-3.5 rounded-full bg-white border-[2.5px] border-emerald-500 shadow-xs" />
                          )}
                        </div>

                        {/* Bottom route segment */}
                        {!isLast ? (
                          <div
                            className={`w-[3px] flex-1 min-h-[14px] ${
                              bottomEdgeIsPast
                                ? 'border-l-2 border-dashed border-slate-300 w-0'
                                : 'bg-emerald-500'
                            }`}
                          />
                        ) : (
                          <div className="flex-1 min-h-[14px]" />
                        )}
                      </div>

                      {/* Stop Label & Metadata */}
                      <div className="flex-1 min-w-0 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm leading-snug ${
                              isCurrent
                                ? 'text-emerald-900 font-bold'
                                : isLast
                                ? 'text-slate-900 font-semibold'
                                : isPast
                                ? 'text-slate-600 font-medium'
                                : 'text-slate-900 font-medium'
                            }`}
                          >
                            {stop.name}
                          </span>

                          {isCurrent && (
                            <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-200/70 px-2 py-0.5 rounded-full flex-shrink-0">
                              You are here
                            </span>
                          )}
                          {!isCurrent && isFirst && (
                            <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full flex-shrink-0">
                              Start
                            </span>
                          )}
                          {!isCurrent && isLast && (
                            <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200/70 px-2 py-0.5 rounded-full flex-shrink-0">
                              End
                            </span>
                          )}
                          {!isCurrent && !isLast && stopsAway !== null && (
                            <span className="text-[11px] font-medium text-slate-400 tabular-nums flex-shrink-0">
                              +{stopsAway}
                            </span>
                          )}
                        </div>

                        {(stop.sub_name || stop.distance || stop.time > 0) && (
                          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap tabular-nums">
                            {stop.sub_name && <span>{stop.sub_name}</span>}
                            {stop.sub_name && stop.distance && <span className="text-slate-300">·</span>}
                            {stop.distance && <span>{stop.distance}</span>}
                            {stop.time > 0 && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span>~{stop.time} min</span>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="min-h-screen bg-slate-50 text-slate-900"
    >
      <div className="max-w-xl mx-auto px-4 py-5 sm:py-8">
        {/* Top Support Bar with beUI spring collapse */}
        <DismissibleBanner show={showSupportBanner} className="mb-4">
          <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2.5">
            <a
              href="https://buymeacoffee.com/mzhafran"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 min-w-0 flex-1 group"
            >
              <motion.div
                whileHover={{ rotate: -8, scale: 1.08 }}
                transition={BEUI_SNAPPY}
                className="w-7 h-7 rounded-lg bg-[#FFDD00] flex items-center justify-center flex-shrink-0"
              >
                <Coffee className="w-3.5 h-3.5 text-slate-900" />
              </motion.div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  Keep Hop-on SG free & ad-free
                </p>
                <p className="text-[11px] text-amber-900/70 truncate">
                  Buy me a coffee
                </p>
              </div>
            </a>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <motion.a
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.94 }}
                transition={BEUI_SNAPPY}
                href="https://buymeacoffee.com/mzhafran"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 bg-[#FFDD00] hover:bg-[#f5d400] text-slate-900 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                Support
              </motion.a>
              <TactileButton
                onClick={handleDismissSupport}
                className="p-1 text-amber-900/50 hover:text-amber-900 hover:bg-amber-200/50 rounded-lg transition-colors cursor-pointer"
                aria-label="Dismiss support message"
              >
                <X className="w-3.5 h-3.5" />
              </TactileButton>
            </div>
          </div>
        </DismissibleBanner>

        {/* Sticky Top Header */}
        <motion.header
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={BEUI_SPRING}
          className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-sm pb-3 pt-1"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <TactileButton
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Stops</span>
            </TactileButton>

            <div className="flex items-center gap-2">
              <TactileButton
                onClick={handleToggleCurrentStopFav}
                className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                  isCurrentStopStarred
                    ? 'bg-amber-50 border-amber-200 text-amber-500'
                    : 'bg-white border-slate-200 text-slate-500 hover:text-amber-500 hover:border-slate-300'
                }`}
                aria-label={isCurrentStopStarred ? 'Remove stop from favorites' : 'Save bus stop'}
                title={isCurrentStopStarred ? 'Saved bus stop' : 'Save bus stop'}
              >
                <Star
                  className={`w-4 h-4 ${
                    isCurrentStopStarred ? 'fill-amber-400 text-amber-500' : ''
                  }`}
                />
              </TactileButton>
              {buses.length > 0 && (
                <TactileButton
                  onClick={() => handleAllServices(buses)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:text-slate-900 hover:border-slate-300 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Map</span>
                </TactileButton>
              )}
              <TactileButton
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-slate-900 hover:border-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
                aria-label="Refresh arrivals"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </TactileButton>
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                {busStopName}
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5 tabular-nums">
                <span className="font-mono font-medium text-slate-600">{busStopCode}</span>
                {lastUpdated && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </span>
                      Updated{' '}
                      {lastUpdated.toLocaleTimeString('en-SG', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </motion.header>

        {/* Bus Arrivals List */}
        {buses.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={BEUI_SPRING}
            className="bg-white rounded-2xl border border-slate-200 p-10 text-center"
          >
            <Bus className="w-7 h-7 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900 mb-1">No buses available</h3>
            <p className="text-xs text-slate-500">There are currently no buses serving this stop.</p>
          </motion.div>
        ) : (
          <>
            {/* Compact Crowd Indicator Key */}
            <div className="flex items-center justify-end gap-3.5 px-1 mb-2.5 text-[11px] font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CrowdBars load="low" label="Seats available" />
                <span>Seats</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CrowdBars load="medium" label="Standing available" />
                <span>Standing</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CrowdBars load="high" label="Limited standing" />
                <span>Crowded</span>
              </span>
            </div>

            <StaggerContainer className="space-y-2.5">
            {orderedBuses.map((bus, index) => {
              const category = getServiceCategory(bus.number);
              const isStarred = isFavService(busStopCode, bus.number, favServices);
              return (
                <StaggerItem key={`${bus.number}-${index}`}>
                  <motion.div
                    role="button"
                    tabIndex={0}
                    whileHover={{ y: -2, boxShadow: '0 6px 20px -6px rgba(15, 23, 42, 0.08)' }}
                    whileTap={{ scale: 0.985 }}
                    transition={BEUI_SNAPPY}
                    onClick={() => setSelectedBus(bus)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedBus(bus);
                      }
                    }}
                    className={`w-full text-left bg-white rounded-2xl border shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-colors p-4 group cursor-pointer ${
                      isStarred
                        ? 'border-amber-200/90 hover:border-amber-300'
                        : 'border-slate-200/90 hover:border-slate-300'
                    }`}
                  >
                    {/* Top Row: Service Number + Destination + Star + Chevron */}
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="bg-slate-900 text-white min-w-[3.25rem] h-10 px-2.5 rounded-xl flex items-center justify-center flex-shrink-0">
                          <span className="text-base font-bold tracking-tight tabular-nums">
                            {bus.number}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-sm sm:text-[15px] font-semibold text-slate-900 truncate leading-snug">
                            {bus.destination}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                            {bus.operator && <span>{getOperatorName(bus.operator)}</span>}
                            {category && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span className="font-medium text-slate-700">{category}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.8 }}
                          transition={BEUI_SNAPPY}
                          onClick={(e) => handleToggleServiceFav(e, bus)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            isStarred
                              ? 'text-amber-500 hover:bg-amber-50'
                              : 'text-slate-300 hover:text-amber-500 hover:bg-slate-100'
                          }`}
                          aria-label={
                            isStarred
                              ? `Remove bus ${bus.number} from favorites`
                              : `Save bus ${bus.number} to favorites`
                          }
                          title={isStarred ? 'Pinned favorite' : 'Pin bus service'}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              isStarred ? 'fill-amber-400 text-amber-500' : ''
                            }`}
                          />
                        </motion.button>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-1 transition-transform duration-200 flex-shrink-0" />
                      </div>
                    </div>

                    {/* Arrival Times Grid */}
                    <div className="grid grid-cols-3 gap-2">
                      {bus.arrivals.slice(0, 3).map((time, idx) => {
                        const loadStyle = getLoadStyle(time !== null ? bus.load?.[idx] : null);
                        const busType = bus.type?.[idx];
                        const isWab =
                          (Array.isArray(bus.feature) ? bus.feature[idx] : bus.feature) === 'WAB';
                        const isArriving = time === 0;

                        return (
                          <div
                            key={idx}
                            className={`rounded-xl border px-2.5 py-2 transition-colors ${loadStyle.card} ${
                              idx > 0 ? 'opacity-85' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`text-lg sm:text-xl font-bold tracking-tight tabular-nums leading-none ${
                                  time === null ? 'text-slate-400' : 'text-slate-900'
                                }`}
                              >
                                <AnimatedArrivalValue
                                  value={time === null ? '—' : isArriving ? 'Arr' : time}
                                />
                                {time !== null && !isArriving && (
                                  <span className="text-[11px] font-medium text-slate-500 ml-0.5">
                                    min
                                  </span>
                                )}
                              </span>
                              <CrowdBars
                                load={time !== null ? bus.load?.[idx] : null}
                                label={time !== null ? loadStyle.label : 'No arrival'}
                              />
                            </div>

                            <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px]">
                              {time !== null && busType ? (
                                <span
                                  className="inline-flex items-center gap-1 text-slate-600 min-w-0"
                                  title={busType}
                                >
                                  {busType === 'Double Deck' ? (
                                    <DoubleDeckBus className="w-3.5 h-3.5 flex-shrink-0" />
                                  ) : busType === 'Bendy' ? (
                                    <BendyBus className="w-4 h-3.5 flex-shrink-0" />
                                  ) : (
                                    <SingleDeckBus className="w-3.5 h-3.5 flex-shrink-0" />
                                  )}
                                  <span className="font-medium truncate">
                                    {busType === 'Double Deck'
                                      ? 'Double'
                                      : busType === 'Bendy'
                                      ? 'Bendy'
                                      : 'Single'}
                                  </span>
                                </span>
                              ) : (
                                <span className="text-slate-400 font-medium">N/A</span>
                              )}

                              {time !== null && isWab && (
                                <span
                                  className="text-blue-600 leading-none"
                                  title="Wheelchair accessible"
                                  aria-label="Wheelchair accessible"
                                >
                                  ♿
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
          </>
        )}

        {/* Quiet Footer */}
        <footer className="mt-6 pb-4 text-center text-xs text-slate-400 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <span>LTA DataMall</span>
          <span>·</span>
          <span>Auto-updates every 15s</span>
          <span>·</span>
          <a
            href="https://buymeacoffee.com/mzhafran"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-600 underline underline-offset-2 transition-colors"
          >
            Support
          </a>
        </footer>
      </div>
    </motion.div>
  );
}

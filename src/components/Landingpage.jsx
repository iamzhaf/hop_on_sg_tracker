import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Navigation, Bus, ChevronRight, Loader, AlertCircle, X, Layers, Coffee, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Papa from 'papaparse';
import '../App.css';
import NearbyServices from './NearbyServices';
import LanguageSwitcher from './LanguageSwitcher';
import { BEUI_SPRING, BEUI_SNAPPY } from './beui/motionConfig';
import {
  DismissibleBanner,
  SpringTabs,
  StaggerContainer,
  StaggerItem,
  TactileButton,
} from './beui/MotionPrimitives';
import {
  getFavStops,
  getFavServices,
  isFavStop,
  toggleFavStop,
  toggleFavService,
} from '../utils/favorites';
import { useLanguage } from '../i18n/useLanguage';

const DEFAULT_LOCATION = { latitude: 1.3048, longitude: 103.8318 };

export default function LandingPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('nearby');
  const hasGeolocation = typeof navigator !== 'undefined' && Boolean(navigator.geolocation);
  const [userLocation, setUserLocation] = useState(() => (hasGeolocation ? null : DEFAULT_LOCATION));
  const [locationLoading, setLocationLoading] = useState(hasGeolocation);
  const [locationErrorKey, setLocationErrorKey] = useState(() =>
    hasGeolocation ? null : 'defaultLocation'
  );
  const [busStopsData, setBusStopsData] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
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

  const handleToggleFavStop = (e, stop) => {
    e.stopPropagation();
    setFavStops(toggleFavStop(stop));
  };

  const handleRemoveFavService = (e, entry) => {
    e.stopPropagation();
    setFavServices(toggleFavService(entry));
  };

  const csvUrl = `${import.meta.env.BASE_URL}data/busstops.csv`;

  const cleanBusDescription = (description) => {
    return (description ?? '')
      .replace(/\s*\/\s*/g, '-')
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .toLowerCase();
  };

  const haversine = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const toRadians = (degrees) => degrees * (Math.PI / 180);
    const dlat = toRadians(lat2 - lat1);
    const dlon = toRadians(lon2 - lon1);
    const a =
      Math.sin(dlat / 2) ** 2 +
      Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dlon / 2) ** 2;
    const c = 2 * Math.asin(Math.sqrt(a));
    const km = R * c;

    if (km < 1) {
      return { value: km * 1000, unit: 'm' };
    }
    return { value: km, unit: 'km' };
  };

  const formatDistance = (distanceObj) => {
    if (!distanceObj) return '—';
    if (distanceObj.unit === 'm') return `${Math.round(distanceObj.value)}m`;
    return `${distanceObj.value.toFixed(1)}km`;
  };

  const handleRetryLoad = () => {
    setDataLoading(true);
    setDataError(null);
    setReloadCount((c) => c + 1);
  };

  useEffect(() => {
    let cancelled = false;

    fetch(csvUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return response.text();
      })
      .then((csvText) => {
        if (cancelled) return;
        Papa.parse(csvText, {
          header: true,
          skipEmptyLines: true,
          dynamicTyping: false,
          complete: (results) => {
            if (cancelled) return;
            const stops = results.data
              .map((row) => ({
                code: row.BusStopCode || row.busStopCode,
                name: row.Description || row.description,
                road: row.RoadName || row.roadName,
                latitude: parseFloat(row.Latitude || row.latitude),
                longitude: parseFloat(row.Longitude || row.longitude),
              }))
              .filter(
                (stop) =>
                  stop.code &&
                  stop.name &&
                  !isNaN(stop.latitude) &&
                  !isNaN(stop.longitude)
              );

            if (stops.length === 0) {
              setDataError('No valid bus stops found.');
              setDataLoading(false);
              return;
            }

            setBusStopsData(stops);
            setDataLoading(false);
          },
          error: (error) => {
            if (cancelled) return;
            setDataError(`Unable to read bus stop data: ${error.message}`);
            setDataLoading(false);
          },
        });
      })
      .catch((error) => {
        if (cancelled) return;
        setDataError(`Failed to load bus stops: ${error.message}`);
        setDataLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [csvUrl, reloadCount]);

  useEffect(() => {
    if (!hasGeolocation) return;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLocationLoading(false);
      },
      () => {
        setLocationErrorKey('locationUnavailable');
        setUserLocation(DEFAULT_LOCATION);
        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, [hasGeolocation]);

  const busStops = useMemo(() => {
    if (!userLocation || busStopsData.length === 0) return [];
    return busStopsData
      .map((stop) => {
        const distance = haversine(
          userLocation.latitude,
          userLocation.longitude,
          stop.latitude,
          stop.longitude
        );
        const distanceValue = distance.unit === 'km' ? distance.value : distance.value / 1000;
        const estimated_walking_time = (distanceValue / 3.89) * 60 + 2;
        return {
          ...stop,
          distance,
          distanceValue,
          estimated_walking_time,
        };
      })
      .sort((a, b) => a.distanceValue - b.distanceValue);
  }, [userLocation, busStopsData]);

  const busStopsByCode = useMemo(() => {
    const map = new Map();
    busStops.forEach((s) => map.set(String(s.code), s));
    return map;
  }, [busStops]);

  const enrichedFavStops = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return favStops
      .map((saved) => busStopsByCode.get(String(saved.code)) || saved)
      .filter((stop) => {
        if (!query) return true;
        return (
          (stop.name || '').toLowerCase().includes(query) ||
          String(stop.code).toLowerCase().includes(query) ||
          (stop.road || '').toLowerCase().includes(query)
        );
      });
  }, [favStops, busStopsByCode, searchQuery]);

  const filteredFavServices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return favServices;
    return favServices.filter(
      (svc) =>
        String(svc.serviceNo).toLowerCase().includes(query) ||
        (svc.busStopName || '').toLowerCase().includes(query) ||
        String(svc.busStopCode).toLowerCase().includes(query) ||
        (svc.destination || '').toLowerCase().includes(query)
    );
  }, [favServices, searchQuery]);

  const hasStopsWithin500m = useMemo(
    () => busStops.some((stop) => stop.distanceValue <= 0.5),
    [busStops]
  );

  const filteredStops = useMemo(() => {
    if (busStops.length === 0) return [];
    const query = searchQuery.trim().toLowerCase();

    if (query) {
      const matched = busStops.filter(
        (stop) =>
          stop.name.toLowerCase().includes(query) ||
          stop.code.toLowerCase().includes(query) ||
          (stop.road && stop.road.toLowerCase().includes(query))
      );
      if (activeTab === 'az') {
        return [...matched].sort((a, b) => a.name.localeCompare(b.name));
      }
      return matched;
    }

    if (activeTab === 'nearby') {
      const within500m = busStops.filter((stop) => stop.distanceValue <= 0.5);
      return within500m.length > 0 ? within500m : busStops.slice(0, 10);
    }

    return [...busStops].sort((a, b) => a.name.localeCompare(b.name));
  }, [searchQuery, busStops, activeTab]);

  const nearbyStopsForServices = useMemo(() => {
    const within500m = busStops.filter((stop) => stop.distanceValue <= 0.5);
    return within500m.length > 0 ? within500m : busStops.slice(0, 10);
  }, [busStops]);

  const handleBusStopClick = (stop) => {
    const cleanDescription = cleanBusDescription(stop.name);
    navigate(`/dashboards/${stop.code}/${cleanDescription}/${stop.latitude}/${stop.longitude}`);
  };

  const handleFavServiceClick = (svc) => {
    const desc = svc.description || cleanBusDescription(svc.busStopName);
    navigate(`/dashboards/${svc.busStopCode}/${desc}/${svc.lat}/${svc.long}`);
  };

  const totalSavedCount = favStops.length + favServices.length;

  const tabs = useMemo(
    () => [
      { id: 'nearby', label: t('tabNearby') },
      {
        id: 'saved',
        label: totalSavedCount > 0 ? `${t('tabSaved')} (${totalSavedCount})` : t('tabSaved'),
        icon: (
          <Star
            className={`w-3.5 h-3.5 ${
              totalSavedCount > 0 ? 'fill-amber-400 text-amber-500' : ''
            }`}
          />
        ),
      },
      { id: 'az', label: t('tabAZ') },
      { id: 'services', label: t('tabServices'), icon: <Layers className="w-3.5 h-3.5" /> },
    ],
    [totalSavedCount, t]
  );

  if (dataError) {
    return (
      <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={BEUI_SPRING}
          className="bg-white rounded-2xl border border-slate-200 p-6 text-center max-w-sm w-full"
        >
          <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-6 h-6 text-red-500" />
          </div>
          <h2 className="text-base font-semibold text-slate-900 mb-1">{t('unableToLoadStops')}</h2>
          <p className="text-slate-500 text-sm mb-5">{dataError}</p>
          <TactileButton
            onClick={handleRetryLoad}
            className="w-full px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {t('tryAgain')}
          </TactileButton>
        </motion.div>
      </div>
    );
  }

  if (locationLoading || dataLoading) {
    return (
      <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={BEUI_SPRING}
          className="text-center"
        >
          <Loader className="w-6 h-6 text-slate-500 animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-800">
            {dataLoading ? t('loadingStops') : t('findingStops')}
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="min-h-screen w-full bg-slate-50 text-slate-900"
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
                  {t('supportTitle')}
                </p>
                <p className="text-[11px] text-amber-900/70 truncate">
                  {t('supportSubtitle')}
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
                {t('supportBtn')}
              </motion.a>
              <TactileButton
                onClick={handleDismissSupport}
                className="p-1 text-amber-900/50 hover:text-amber-900 hover:bg-amber-200/50 rounded-lg transition-colors cursor-pointer"
                aria-label={t('dismissSupport')}
              >
                <X className="w-3.5 h-3.5" />
              </TactileButton>
            </div>
          </div>
        </DismissibleBanner>

        {/* Compact Top Bar */}
        <motion.header
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={BEUI_SPRING}
          className="flex items-center justify-between gap-2 mb-5"
        >
          <div className="flex items-center gap-2.5">
            <motion.div
              whileHover={{ rotate: -6, scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              transition={BEUI_SNAPPY}
              className="w-8 h-8 rounded-xl bg-slate-900 flex items-center justify-center"
            >
              <Bus className="w-4 h-4 text-white" />
            </motion.div>
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-900 text-base tracking-tight">Hop-on SG</span>
              <img src="/singapore.png" alt="SG" className="h-4 w-auto" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 rounded-full">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>{t('live')}</span>
            </div>
          </div>
        </motion.header>

        {/* Subtle Location Fallback Notice */}
        <AnimatePresence>
          {locationErrorKey && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={BEUI_SPRING}
              className="mb-4 px-3.5 py-2.5 bg-amber-50 border border-amber-200/80 rounded-xl text-xs text-amber-800 flex items-center gap-2"
            >
              <Navigation className="w-3.5 h-3.5 flex-shrink-0 text-amber-600" />
              <span>{t(locationErrorKey)}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sticky Search & beUI SpringTabs */}
        <div className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-sm pt-1 pb-3">
          <div className="relative mb-2.5">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
            <input
              type="text"
              placeholder={
                activeTab === 'saved' ? t('searchSavedPlaceholder') : t('searchPlaceholder')
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-3 bg-white border border-slate-200 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.03)] focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 transition-all text-sm text-slate-900 placeholder-slate-400"
            />
            <AnimatePresence>
              {searchQuery && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={BEUI_SNAPPY}
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                  aria-label={t('clearSearch')}
                >
                  <X className="w-4 h-4" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="overflow-x-auto no-scrollbar">
              <SpringTabs
                tabs={tabs}
                activeId={activeTab}
                onChange={setActiveTab}
                layoutId="landing-filter-pill"
              />
            </div>

            <span className="text-xs text-slate-500 font-medium tabular-nums">
              {activeTab === 'services'
                ? hasStopsWithin500m
                  ? t('within500m')
                  : t('nearestStops')
                : activeTab === 'saved'
                ? t('savedSummary', {
                    stops: enrichedFavStops.length,
                    buses: filteredFavServices.length,
                  })
                : searchQuery.trim()
                ? filteredStops.length === 1
                  ? t('oneResult')
                  : t('countResults', { count: filteredStops.length })
                : activeTab === 'nearby'
                ? hasStopsWithin500m
                  ? t('countWithin500m', { count: filteredStops.length })
                  : t('nearestCountOver500m', { count: filteredStops.length })
                : t('countStops', { count: busStops.length.toLocaleString() })}
            </span>
          </div>
        </div>

        {/* Main Content with smooth tab transition */}
        <AnimatePresence mode="wait">
          {activeTab === 'services' ? (
            <motion.div
              key="services-view"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={BEUI_SPRING}
            >
              <NearbyServices userLocation={userLocation} busStops={nearbyStopsForServices} />
            </motion.div>
          ) : activeTab === 'saved' ? (
            <motion.div
              key="saved-view"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={BEUI_SPRING}
              className="space-y-4"
            >
              {enrichedFavStops.length === 0 && filteredFavServices.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                  <div className="w-11 h-11 rounded-full bg-amber-50 border border-amber-200/70 flex items-center justify-center mx-auto mb-3">
                    <Star className="w-5 h-5 text-amber-500" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-1">
                    {searchQuery.trim() ? t('noMatchingFavorites') : t('noSavedYet')}
                  </h3>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    {searchQuery.trim() ? t('tryDifferentSearch') : t('noSavedHint')}
                  </p>
                </div>
              ) : (
                <>
                  {/* Favorite Services */}
                  {filteredFavServices.length > 0 && (
                    <div>
                      <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-1 mb-2">
                        {t('favoriteServices')}
                      </h2>
                      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_3px_rgba(0,0,0,0.02)] overflow-hidden">
                        <StaggerContainer className="divide-y divide-slate-100">
                          {filteredFavServices.map((svc) => (
                            <StaggerItem key={`${svc.busStopCode}-${svc.serviceNo}`}>
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() => handleFavServiceClick(svc)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handleFavServiceClick(svc);
                                  }
                                }}
                                className="w-full text-left px-4 py-3.5 hover:bg-slate-50 active:bg-slate-100/70 transition-colors flex items-center justify-between gap-3 group cursor-pointer"
                              >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <div className="bg-slate-900 text-white min-w-[3rem] h-9 px-2 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <span className="text-sm font-bold tabular-nums">
                                      {svc.serviceNo}
                                    </span>
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="text-sm font-semibold text-slate-900 truncate leading-snug">
                                      {svc.destination
                                        ? t('toDest', { dest: svc.destination })
                                        : svc.busStopName}
                                    </div>
                                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                                      <span className="truncate">{svc.busStopName}</span>
                                      <span className="text-slate-300">·</span>
                                      <span className="font-mono text-slate-600 tabular-nums flex-shrink-0">
                                        {svc.busStopCode}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                  <motion.button
                                    type="button"
                                    whileTap={{ scale: 0.82 }}
                                    transition={BEUI_SNAPPY}
                                    onClick={(e) => handleRemoveFavService(e, svc)}
                                    className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-500 cursor-pointer"
                                    aria-label={`Remove bus ${svc.serviceNo} from favorites`}
                                  >
                                    <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                                  </motion.button>
                                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-all" />
                                </div>
                              </div>
                            </StaggerItem>
                          ))}
                        </StaggerContainer>
                      </div>
                    </div>
                  )}

                  {/* Favorite Bus Stops */}
                  {enrichedFavStops.length > 0 && (
                    <div>
                      <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-1 mb-2">
                        {t('favoriteStops')}
                      </h2>
                      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_3px_rgba(0,0,0,0.02)] overflow-hidden">
                        <StaggerContainer className="divide-y divide-slate-100">
                          {enrichedFavStops.map((stop) => {
                            const isClose = stop.distanceValue != null && stop.distanceValue < 0.5;
                            return (
                              <StaggerItem key={stop.code}>
                                <div
                                  role="button"
                                  tabIndex={0}
                                  onClick={() => handleBusStopClick(stop)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      handleBusStopClick(stop);
                                    }
                                  }}
                                  className="w-full text-left px-4 py-3.5 hover:bg-slate-50 active:bg-slate-100/70 transition-colors flex items-center justify-between gap-3 group cursor-pointer"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[15px] font-semibold text-slate-900 truncate leading-snug">
                                      {stop.name}
                                    </div>
                                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                                      <span className="font-mono font-medium text-slate-600 tabular-nums">
                                        {stop.code}
                                      </span>
                                      {stop.road && (
                                        <>
                                          <span className="text-slate-300">·</span>
                                          <span className="truncate">{stop.road}</span>
                                        </>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 flex-shrink-0">
                                    {stop.distance && (
                                      <div className="text-right tabular-nums">
                                        <div
                                          className={`text-xs font-semibold ${
                                            isClose ? 'text-emerald-600' : 'text-slate-700'
                                          }`}
                                        >
                                          {formatDistance(stop.distance)}
                                        </div>
                                        <div className="text-[11px] text-slate-400">
                                          {t('minWalk', { min: Math.ceil(stop.estimated_walking_time) })}
                                        </div>
                                      </div>
                                    )}
                                    <motion.button
                                      type="button"
                                      whileTap={{ scale: 0.82 }}
                                      transition={BEUI_SNAPPY}
                                      onClick={(e) => handleToggleFavStop(e, stop)}
                                      className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-500 cursor-pointer"
                                      aria-label={`Remove ${stop.name} from favorites`}
                                    >
                                      <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                                    </motion.button>
                                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-all" />
                                  </div>
                                </div>
                              </StaggerItem>
                            );
                          })}
                        </StaggerContainer>
                      </div>
                    </div>
                  )}
                </>
              )}
            </motion.div>
          ) : filteredStops.length === 0 ? (
            <motion.div
              key="empty-view"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={BEUI_SPRING}
              className="bg-white rounded-2xl border border-slate-200 p-10 text-center"
            >
              <Search className="w-7 h-7 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-slate-900 mb-1">{t('noMatchingStops')}</h3>
              <p className="text-xs text-slate-500 mb-4">{t('noMatchingStopsHint')}</p>
              <TactileButton
                onClick={() => setSearchQuery('')}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {t('clearSearch')}
              </TactileButton>
            </motion.div>
          ) : (
            <motion.div
              key={`stops-view-${activeTab}-${searchQuery ? 'search' : 'browse'}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={BEUI_SPRING}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_3px_rgba(0,0,0,0.02)] overflow-hidden"
            >
              <StaggerContainer className="divide-y divide-slate-100">
                {filteredStops.slice(0, 25).map((stop) => {
                  const isClose = stop.distanceValue < 0.5;
                  const starred = isFavStop(stop.code, favStops);
                  return (
                    <StaggerItem key={stop.code}>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => handleBusStopClick(stop)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleBusStopClick(stop);
                          }
                        }}
                        className="w-full text-left px-4 py-3.5 hover:bg-slate-50 active:bg-slate-100/70 transition-colors flex items-center justify-between gap-3 group cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-[15px] font-semibold text-slate-900 truncate leading-snug">
                            {stop.name}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                            <span className="font-mono font-medium text-slate-600 tabular-nums">
                              {stop.code}
                            </span>
                            {stop.road && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span className="truncate">{stop.road}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <div className="text-right tabular-nums">
                            <div
                              className={`text-xs font-semibold ${
                                isClose ? 'text-emerald-600' : 'text-slate-700'
                              }`}
                            >
                              {formatDistance(stop.distance)}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {t('minWalk', { min: Math.ceil(stop.estimated_walking_time) })}
                            </div>
                          </div>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.8 }}
                            transition={BEUI_SNAPPY}
                            onClick={(e) => handleToggleFavStop(e, stop)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              starred
                                ? 'text-amber-500 hover:bg-amber-50'
                                : 'text-slate-300 hover:text-amber-500 hover:bg-slate-100'
                            }`}
                            aria-label={starred ? `Unstar ${stop.name}` : `Star ${stop.name}`}
                          >
                            <Star
                              className={`w-4 h-4 ${starred ? 'fill-amber-400 text-amber-500' : ''}`}
                            />
                          </motion.button>
                          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-transform duration-200" />
                        </div>
                      </div>
                    </StaggerItem>
                  );
                })}
              </StaggerContainer>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Minimal Footer */}
        <footer className="mt-6 pb-4 text-center text-xs text-slate-400 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <span>{t('dataByLta')}</span>
          <span>·</span>
          <a
            href="https://buymeacoffee.com/mzhafran"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-600 underline underline-offset-2 transition-colors"
          >
            {t('supportBtn')}
          </a>
          <span>·</span>
          <span>© 2025 Hop-On SG</span>
        </footer>
      </div>
    </motion.div>
  );
}

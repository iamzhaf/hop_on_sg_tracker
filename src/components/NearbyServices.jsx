import React, { useState, useEffect } from 'react';
import { ChevronRight, Loader, AlertCircle, ArrowRight, Repeat } from 'lucide-react';
import { motion } from 'framer-motion';
import RouteMap from './RouteMap';
import { BEUI_SNAPPY } from './beui/motionConfig';
import { StaggerContainer, StaggerItem } from './beui/MotionPrimitives';
import { useLanguage } from '../i18n/useLanguage';

const API_URL = import.meta.env.VITE_BACKEND_API_URL;

export default function NearbyServices({ userLocation, busStops }) {
  const { t } = useLanguage();
  const [nearbyServices, setNearbyServices] = useState([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDirection, setSelectedDirection] = useState(null);

  useEffect(() => {
    if (!API_URL || !userLocation || !busStops || busStops.length === 0) return;

    const busStopCodes = busStops.map((stop) => stop.code);
    const distance = busStops.map((stop) => Math.round(stop.distanceValue * 1000));

    const fetchNearbyServices = async () => {
      try {
        setNearbyLoading(true);
        setNearbyError(null);

        const response = await fetch(`${API_URL}/api/fetch_all_nearby_bus_services`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ busStopCodes, distance }),
        });

        const data = await response.json();

        if (!Array.isArray(data)) {
          setNearbyServices([]);
          return;
        }

        const sorted = [...data].sort((a, b) => (a.distance || 0) - (b.distance || 0));
        setNearbyServices(sorted);
      } catch (error) {
        console.error('Error fetching nearby services:', error);
        setNearbyError(error.message || 'Failed to load nearby services.');
      } finally {
        setNearbyLoading(false);
      }
    };

    fetchNearbyServices();
  }, [userLocation, busStops]);

  const handleServiceClick = (service) => {
    setSelectedService(service);
    setSelectedDirection(service.direction || service.Direction);
  };

  if (nearbyLoading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <Loader className="w-5 h-5 text-slate-500 animate-spin mx-auto mb-2" />
        <p className="text-xs font-medium text-slate-600">{t('loadingNearbyServices')}</p>
      </div>
    );
  }

  if (nearbyError) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-4 flex items-center justify-center gap-2 text-red-600">
        <AlertCircle className="w-4 h-4 flex-shrink-0" />
        <p className="text-xs font-medium">{nearbyError}</p>
      </div>
    );
  }

  if (selectedService) {
    return (
      <RouteMap
        service={selectedService}
        direction={selectedDirection}
        userLocation={userLocation}
        onBack={() => setSelectedService(null)}
      />
    );
  }

  if (!nearbyServices.length) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <p className="text-xs text-slate-500">{t('noNearbyServices')}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_3px_rgba(0,0,0,0.02)] overflow-hidden">
      <StaggerContainer className="divide-y divide-slate-100">
        {nearbyServices.map((service, index) => {
          const isLoop =
            service.Start_Desc &&
            service.Dest_Desc &&
            service.Start_Desc === service.Dest_Desc;

          return (
            <StaggerItem key={`${service.ServiceNo}-${service.BusStopCode}-${index}`}>
              <motion.button
                type="button"
                whileHover={{ backgroundColor: 'rgba(248, 250, 252, 1)' }}
                whileTap={{ scale: 0.985 }}
                transition={BEUI_SNAPPY}
                onClick={() => handleServiceClick(service)}
                className="w-full text-left px-4 py-3.5 transition-colors flex items-center justify-between gap-3 group cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="bg-slate-900 text-white min-w-[3rem] h-9 px-2 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold tabular-nums">{service.ServiceNo}</span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-900 flex items-center gap-1.5 flex-wrap leading-snug">
                      {isLoop ? (
                        <>
                          <Repeat className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span className="truncate">{service.Start_Desc}</span>
                        </>
                      ) : (
                        <>
                          <span className="truncate">{service.Start_Desc}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span className="truncate">{service.Dest_Desc}</span>
                        </>
                      )}
                    </div>

                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                      <span className="truncate">{service.BusStopDesc}</span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-slate-600 flex-shrink-0 tabular-nums">
                        {service.BusStopCode}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs font-semibold text-emerald-600 tabular-nums">
                    {service.distance}m
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-1 transition-transform duration-200" />
                </div>
              </motion.button>
            </StaggerItem>
          );
        })}
      </StaggerContainer>
    </div>
  );
}

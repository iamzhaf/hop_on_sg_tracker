const FAV_STOPS_KEY = 'hopon_fav_stops';
const FAV_SERVICES_KEY = 'hopon_fav_services';

const readJson = (key, fallback = []) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
};

export const getFavStops = () => readJson(FAV_STOPS_KEY, []);

export const isFavStop = (code, list = getFavStops()) =>
  list.some((item) => String(item.code) === String(code));

export const toggleFavStop = (stop) => {
  const current = getFavStops();
  const exists = current.some((item) => String(item.code) === String(stop.code));
  const next = exists
    ? current.filter((item) => String(item.code) !== String(stop.code))
    : [
        {
          code: String(stop.code),
          name: stop.name || '',
          road: stop.road || '',
          latitude: stop.latitude,
          longitude: stop.longitude,
        },
        ...current,
      ];
  writeJson(FAV_STOPS_KEY, next);
  return next;
};

export const getFavServices = () => readJson(FAV_SERVICES_KEY, []);

export const serviceKey = (busStopCode, serviceNo) =>
  `${String(busStopCode)}:${String(serviceNo)}`;

export const isFavService = (busStopCode, serviceNo, list = getFavServices()) => {
  const key = serviceKey(busStopCode, serviceNo);
  return list.some((item) => serviceKey(item.busStopCode, item.serviceNo) === key);
};

export const toggleFavService = (entry) => {
  const current = getFavServices();
  const key = serviceKey(entry.busStopCode, entry.serviceNo);
  const exists = current.some(
    (item) => serviceKey(item.busStopCode, item.serviceNo) === key
  );
  const next = exists
    ? current.filter((item) => serviceKey(item.busStopCode, item.serviceNo) !== key)
    : [
        {
          busStopCode: String(entry.busStopCode),
          busStopName: entry.busStopName || '',
          description: entry.description || '',
          lat: entry.lat,
          long: entry.long,
          serviceNo: String(entry.serviceNo),
          destination: entry.destination || '',
        },
        ...current,
      ];
  writeJson(FAV_SERVICES_KEY, next);
  return next;
};

import { useEffect, useState, useRef } from "react";
import { Polyline } from "react-leaflet";
import type { OrgListItem } from "@/lib/api";

type Geo = { lat: number; lng: number };

// Компонент для отображения маршрута по дорогам
interface RouteLayerProps {
  route: { user: Geo; org: OrgListItem } | null;
  onClearRoute: () => void;
  onRouteInfo: (orgId: string, info: { distance: string; time: string } | null) => void;
}

interface OSRMResponse {
  routes: Array<{
    geometry: {
      coordinates: [number, number][]; // [lng, lat]
    };
    distance: number; // в метрах
    duration: number; // в секундах
  }>;
}

export function RouteLayer({ route, onClearRoute, onRouteInfo }: RouteLayerProps) {
  const [routeCoordinates, setRouteCoordinates] = useState<[number, number][]>([]);
  const [routeInfo, setRouteInfo] = useState<{ distance: string; time: string } | null>(null);
  const currentRouteIdRef = useRef<string | null>(null);

  useEffect(() => {
    const routeId = route ? `${route.user.lat}_${route.user.lng}_${route.org.lat}_${route.org.lng}` : null;

    // Предотвращаем повторные запросы для одного и того же маршрута
    if (routeId === currentRouteIdRef.current) {
      return;
    }

    currentRouteIdRef.current = routeId;

    if (!route) {
      setRouteCoordinates([]);
      setRouteInfo(null);
      onRouteInfo('', null);
      return;
    }

    // Запрос к OSRM API с fallback на прямую линию
    fetchRouteFromOSRM(route.user, route.org)
      .then(result => {
        if (result) {
          // Успешно получили маршрут от API
          setRouteCoordinates(result.coordinates);
          setRouteInfo(result.info);
          onRouteInfo(route.org.id, result.info);
          console.log('RouteLayer: Route loaded successfully from API');
        } else {
          // API вернул null - используем fallback
          console.warn('RouteLayer: API returned null, using straight line fallback');
          const fallbackResult = calculateStraightLineRoute(route.user, route.org);
          setRouteCoordinates(fallbackResult.coordinates);
          setRouteInfo(fallbackResult.info);
          onRouteInfo(route.org.id, fallbackResult.info);
        }
      })
      .catch(error => {
        // Ошибка API - используем fallback
        console.error('RouteLayer: API error, using straight line fallback:', error);
        const fallbackResult = calculateStraightLineRoute(route.user, route.org);
        setRouteCoordinates(fallbackResult.coordinates);
        setRouteInfo(fallbackResult.info);
        onRouteInfo(route.org.id, fallbackResult.info);
      });
  }, [route, onRouteInfo]);

  if (!route || routeCoordinates.length === 0) {
    return null;
  }

  return (
    <Polyline
      positions={routeCoordinates}
      color="#3388ff"
      weight={6}
      opacity={0.8}
    />
  );
}

// Функция для получения маршрута от OSRM API
async function fetchRouteFromOSRM(
  user: Geo,
  org: OrgListItem
): Promise<{ coordinates: [number, number][]; info: { distance: string; time: string } } | null> {
  try {
    const url = `https://routing.openstreetmap.de/routed-foot/route/v1/walking/${user.lng},${user.lat};${org.lng},${org.lat}?overview=full&geometries=geojson`;

    console.log('RouteLayer: Fetching route from OSRM');

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data: OSRMResponse = await response.json();

    if (!data.routes || data.routes.length === 0) {
      return null;
    }

    const route = data.routes[0];
    const coordinates: [number, number][] = route.geometry.coordinates.map(coord => [coord[1], coord[0]]); // [lat, lng]

    const distanceKm = (route.distance / 1000).toFixed(1);
    const timeMinutes = Math.round(route.duration / 60);

    const info = {
      distance: `${distanceKm} км`,
      time: timeMinutes > 60
        ? `${Math.floor(timeMinutes / 60)} ч ${timeMinutes % 60} мин`
        : `${timeMinutes} мин`
    };

    return { coordinates, info };
  } catch (error) {
    console.error('RouteLayer: OSRM API error:', error);
    return null;
  }
}


// Функция расчета прямой линии как fallback
function calculateStraightLineRoute(
  user: Geo,
  org: Geo
): { coordinates: [number, number][]; info: { distance: string; time: string } } {
  // Координаты прямой линии между точками
  const coordinates: [number, number][] = [
    [user.lat, user.lng],
    [org.lat, org.lng]
  ];

  // Расчет расстояния
  const distance = calculateDistance(user.lat, user.lng, org.lat, org.lng);
  const distanceKm = distance.toFixed(1);

  // Примерное время (предполагая скорость 5 км/ч для пешехода)
  const timeMinutes = Math.round((distance / 5) * 60);
  const timeString = timeMinutes > 60
    ? `${Math.floor(timeMinutes / 60)} ч ${timeMinutes % 60} мин`
    : `${timeMinutes} мин`;

  const info = {
    distance: `${distanceKm} км`,
    time: timeString
  };

  console.log('RouteLayer: Calculated straight line route:', info);
  return { coordinates, info };
}

// Функция расчета расстояния между двумя точками (в километрах)
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Радиус Земли в километрах
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

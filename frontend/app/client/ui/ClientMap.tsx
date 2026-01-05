"use client";

// Polyfill for deprecated MouseEvent properties used by Leaflet
if (typeof window !== 'undefined') {
  // Polyfill for mozPressure -> pressure
  if (!('mozPressure' in MouseEvent.prototype)) {
    Object.defineProperty(MouseEvent.prototype, 'mozPressure', {
      get() {
        return (this as any).pressure || 0;
      }
    });
  }

  // Polyfill for mozInputSource -> pointerType
  if (!('mozInputSource' in MouseEvent.prototype)) {
    Object.defineProperty(MouseEvent.prototype, 'mozInputSource', {
      get() {
        const pointerType = (this as any).pointerType;
        switch (pointerType) {
          case 'mouse': return 1; // MOUSE
          case 'pen': return 2;   // PEN
          case 'touch': return 5; // TOUCH
          default: return 0;      // UNKNOWN
        }
      }
    });
  }
}

import { MapContainer, Marker, Popup, TileLayer, Polyline } from "react-leaflet";
import L from "leaflet";
import "leaflet-routing-machine";
import { useState } from "react";
import type { OrgListItem } from "@/lib/api";
import { minutesAgo, getMarkerIcon } from "./utils/mapUtils";
import { RouteLayer } from "./components/RouteLayer";
import { MapLegend } from "./components/MapLegend";

// Fix default marker icons in many bundlers
// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Type declarations for leaflet-routing-machine
declare module "leaflet" {
  namespace Routing {
    class Control extends L.Control {
      constructor(options?: any);
      on(event: string, callback: Function): this;
      addTo(map: L.Map): this;
    }

    function control(options?: any): Control;
  }
}



type Geo = { lat: number; lng: number };

export default function ClientMap({
  center,
  items,
}: {
  center: { lat: number; lng: number };
  items: OrgListItem[];
}) {
  const [currentRoute, setCurrentRoute] = useState<{ user: Geo, org: OrgListItem } | null>(null);
  const [routeInfos, setRouteInfos] = useState<{ [orgId: string]: { distance: string; time: string } }>({});
  const [currentRouteInfo, setCurrentRouteInfo] = useState<{ distance: string; time: string } | null>(null);

  // Функция проверки корректности координат
  const isValidCoordinate = (coord: any): coord is number => {
    return typeof coord === 'number' && !isNaN(coord) && isFinite(coord);
  };

  // Проверка валидности геолокации пользователя
  const hasValidLocation = center && isValidCoordinate(center.lat) && isValidCoordinate(center.lng);

  // Функция для показа маршрута с leaflet-routing-machine
  const showRoute = (org: OrgListItem) => {
    // Проверяем корректность геолокации перед созданием маршрута
    if (!hasValidLocation) {
      console.warn('ClientMap: Cannot show route - invalid user location:', center);
      return;
    }

    // Очищаем информацию о старом маршруте
    if (currentRoute) {
      setRouteInfos(prev => {
        const newInfos = { ...prev };
        delete newInfos[currentRoute.org.id];
        return newInfos;
      });
    }
    // Устанавливаем новый маршрут
    setCurrentRoute({ user: center, org });
  };

  // Функция для скрытия маршрута
  const clearRoute = () => {
    if (currentRoute) {
      // Очищаем информацию о маршруте для текущей организации
      setRouteInfos(prev => {
        const newInfos = { ...prev };
        delete newInfos[currentRoute.org.id];
        return newInfos;
      });
    }
    setCurrentRoute(null);
  };

  // Функция для обработки информации о маршруте
  const handleRouteInfo = (orgId: string, info: { distance: string; time: string } | null) => {
    if (info) {
      setRouteInfos(prev => ({ ...prev, [orgId]: info }));
      setCurrentRouteInfo(info);
    } else {
      setCurrentRouteInfo(null);
      setRouteInfos(prev => {
        const newInfos = { ...prev };
        delete newInfos[orgId];
        return newInfos;
      });
    }
  };
  return (
    <div style={{ position: 'relative', height: '100%', width: '100%' }}>
      <MapContainer
      center={[center.lat, center.lng]}
      zoom={14}
      style={{ height: "100%", width: "100%" }}
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {/* Слой маршрута с leaflet-routing-machine */}
      <RouteLayer
        route={currentRoute}
        onClearRoute={clearRoute}
        onRouteInfo={handleRouteInfo}
      />

      {/* Легенда цветов маркеров */}
      <MapLegend />

      <Marker position={[center.lat, center.lng]}>
        <Popup>Вы здесь</Popup>
      </Marker>

      {items.map((o) => (
        <Marker
          key={o.id}
          position={[o.lat, o.lng]}
          icon={getMarkerIcon(o.freeNow, o.totalCapacity)}
        >
          <Popup>
            <div style={{ minWidth: 220 }}>
              {o.imageUrl && (
                <div style={{ marginBottom: 12 }}>
                  <img
                    src={o.imageUrl}
                    alt={o.name}
                    style={{
                      width: "100%",
                      height: "120px",
                      objectFit: "cover",
                      borderRadius: "4px"
                    }}
                  />
                </div>
              )}
              <div style={{ fontWeight: 700 }}>{o.name}</div>
              {o.address ? (
                <div className="muted" style={{ marginTop: 4 }}>
                  {o.address}
                </div>
              ) : null}

              <div style={{ marginTop: 8 }}>
                Свободно сейчас: <b style={{
                  color: o.freeNow === 0 ? '#dc3545' :
                         o.freeNow <= 2 ? '#ffc107' : '#28a745'
                }}>{o.freeNow}</b> / {o.totalCapacity}
              </div>
              <div className="muted" style={{ marginTop: 4 }}>
                Обновлено: {minutesAgo(o.updatedAt)} мин назад
              </div>

              <div className="row" style={{ marginTop: 10 }}>
                {o.telegramUrl ? (
                  <a className="btn" href={o.telegramUrl} target="_blank">
                    Telegram
                  </a>
                ) : (
                  <button className="btn" disabled>
                    Telegram
                  </button>
                )}
                {o.vkUrl ? (
                  <a className="btn secondary" href={o.vkUrl} target="_blank">
                    VK
                  </a>
                ) : (
                  <button className="btn secondary" disabled>
                    VK
                  </button>
                )}
              </div>

              {/* Кнопка маршрута */}
              <div style={{ marginTop: 8 }}>
                {currentRoute?.org.id === o.id ? (
                  <button className="btn secondary" style={{ width: '100%' }} onClick={clearRoute}>
                    🗺️ Скрыть маршрут
                  </button>
                ) : (
                  <button
                    className="btn"
                    style={{ width: '100%' }}
                    onClick={() => showRoute(o)}
                    disabled={!hasValidLocation}
                    title={!hasValidLocation ? 'Геолокация недоступна' : undefined}
                  >
                    🛣️ Показать маршрут
                  </button>
                )}
              </div>

              <div className="muted" style={{ marginTop: 8 }}>
                {routeInfos[o.id] ? (
                  <>
                    <div>🚶 Расстояние по маршруту: {routeInfos[o.id].distance}</div>
                    <div>⏱️ Время: {routeInfos[o.id].time}</div>
                  </>
                ) : (
                  <div>Расстояние: ~{o.distanceMeters} м</div>
                )}
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>

    {/* Информация о маршруте */}
    {currentRouteInfo && (
      <div style={{
        position: 'absolute',
        bottom: 20,
        left: 20,
        background: 'white',
        padding: '10px',
        borderRadius: '4px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
        zIndex: 1000,
        fontSize: '14px'
      }}>
        <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>Маршрут</div>
        <div>Расстояние: {currentRouteInfo?.distance}</div>
        <div>Время: {currentRouteInfo?.time}</div>
        <button
          onClick={clearRoute}
          style={{
            marginTop: '8px',
            padding: '4px 8px',
            background: '#dc3545',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Скрыть маршрут
        </button>
      </div>
    )}
  </div>
  );
}







"use client";

import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import type { OrgListItem } from "@/lib/api";

// Fix default marker icons in many bundlers
// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function minutesAgo(updatedAtIso: string) {
  const updated = new Date(updatedAtIso).getTime();
  const diffMs = Date.now() - updated;
  const mins = Math.max(0, Math.round(diffMs / 60000));
  return mins;
}

export default function ClientMap({
  center,
  items,
}: {
  center: { lat: number; lng: number };
  items: OrgListItem[];
}) {
  return (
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

      <Marker position={[center.lat, center.lng]}>
        <Popup>Вы здесь</Popup>
      </Marker>

      {items.map((o) => (
        <Marker key={o.id} position={[o.lat, o.lng]}>
          <Popup>
            <div style={{ minWidth: 220 }}>
              <div style={{ fontWeight: 700 }}>{o.name}</div>
              {o.address ? (
                <div className="muted" style={{ marginTop: 4 }}>
                  {o.address}
                </div>
              ) : null}

              <div style={{ marginTop: 8 }}>
                Свободно сейчас: <b>{o.freeNow}</b> / {o.totalCapacity}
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

              <div className="muted" style={{ marginTop: 8 }}>
                Расстояние: ~{o.distanceMeters} м
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}







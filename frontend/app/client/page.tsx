"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";

import type { OrgListItem } from "@/lib/api";
import { apiGet } from "@/lib/api";

const ClientMap = dynamic(() => import("./ui/ClientMap"), { ssr: false });

type Geo = { lat: number; lng: number };

export default function ClientPage() {
  const [geo, setGeo] = useState<Geo | null>(null);
  const [items, setItems] = useState<OrgListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [manualLocation, setManualLocation] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);

  const radiusMeters = 5000;

  // Функция для определения местоположения по IP
  const detectLocationByIP = async () => {
    try {
      const response = await fetch('https://ipapi.co/json/');
      const data = await response.json();
      return { lat: data.latitude, lng: data.longitude };
    } catch (error) {
      console.warn('IP geolocation failed:', error);
      return null;
    }
  };

  // Функция для геокодирования адреса
  const geocodeAddress = async (address: string) => {
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`);
      const data = await response.json();
      if (data && data.length > 0) {
        return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
      }
    } catch (error) {
      console.warn('Geocoding failed:', error);
    }
    return null;
  };

  const requestGeolocation = () => {
    const id = navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setError(null);
        setShowManualInput(false);
      },
      async (err) => {
        console.warn('Geolocation error:', err);

        // Попытка определить по IP
        const ipLocation = await detectLocationByIP();
        if (ipLocation) {
          setGeo(ipLocation);
          setError('Местоположение определено приблизительно по IP-адресу. Для большей точности разрешите доступ к геолокации.');
          setShowManualInput(false);
        } else {
          setError(
            'Не удалось определить местоположение. ' +
            'Вы можете ввести адрес вручную или разрешить доступ к геолокации в браузере.'
          );
          setShowManualInput(true);
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
    return () => {
      if (id) navigator.geolocation.clearWatch(id);
    };
  };

  const handleManualLocationSubmit = async () => {
    if (!manualLocation.trim()) return;

    setLoading(true);
    const coords = await geocodeAddress(manualLocation);
    setLoading(false);

    if (coords) {
      setGeo(coords);
      setError(null);
      setShowManualInput(false);
    } else {
      setError('Не удалось найти указанный адрес. Попробуйте другой адрес.');
    }
  };

  useEffect(() => {
    requestGeolocation();
  }, []);

  const fetchNearby = useMemo(() => {
    return async (g: Geo) => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiGet<{ items: OrgListItem[] }>(
          `/orgs/nearby?lat=${encodeURIComponent(g.lat)}&lng=${encodeURIComponent(g.lng)}&radiusMeters=${radiusMeters}`,
        );
        setItems(res.items);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Ошибка загрузки организаций");
      } finally {
        setLoading(false);
      }
    };
  }, []);

  useEffect(() => {
    if (!geo) return;
    void fetchNearby(geo);
    const t = setInterval(() => void fetchNearby(geo), 15000);
    return () => clearInterval(t);
  }, [geo, fetchNearby]);

  return (
    <main className="container">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <Link className="btn secondary" href="/">
          ← Назад
        </Link>
        <div className="muted">
          {loading ? "Обновляем…" : `Рядом: ${items.length}`}
        </div>
      </div>

      <div style={{ height: 12 }} />

      {error ? (
        <div className="card">
          <b>Ошибка</b>
          <div className="muted" style={{ marginTop: 8 }}>
            {error}
          </div>
          {showManualInput && (
            <div style={{ marginTop: 16 }}>
              <div className="muted" style={{ marginBottom: 8 }}>
                Введите ваш адрес:
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  value={manualLocation}
                  onChange={(e) => setManualLocation(e.target.value)}
                  placeholder="Москва, Тверская улица, 1"
                  style={{ flex: 1, padding: 8, border: '1px solid #ccc', borderRadius: 4 }}
                  onKeyPress={(e) => e.key === 'Enter' && handleManualLocationSubmit()}
                />
                <button
                  className="btn"
                  onClick={handleManualLocationSubmit}
                  disabled={loading || !manualLocation.trim()}
                >
                  {loading ? 'Поиск...' : 'Найти'}
                </button>
              </div>
              <button
                className="btn secondary"
                onClick={requestGeolocation}
                style={{ marginTop: 8, width: '100%' }}
              >
                Попробовать геолокацию снова
              </button>
            </div>
          )}
        </div>
      ) : null}

      {!geo ? (
        <div className="card">
          <b>Определяем местоположение…</b>
          <div className="muted" style={{ marginTop: 8 }}>
            Если браузер спросит разрешение — нажмите “Разрешить”.
          </div>
        </div>
      ) : (
        <div className="mapWrap">
          <ClientMap center={geo} items={items} />
        </div>
      )}

      <div style={{ height: 12 }} />
      <div className="muted">
        Обновление каждые ~15 секунд. Статус “свободно” считается как{" "}
        <code>total - occupied</code>.
      </div>
    </main>
  );
}







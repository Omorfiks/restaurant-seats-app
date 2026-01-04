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

  const radiusMeters = 5000;

  useEffect(() => {
    const id = navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      (err) => {
        setError(
          err.message ||
            "Не удалось получить геолокацию. Разрешите доступ и обновите страницу.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
    return () => {
      // noop
      void id;
    };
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







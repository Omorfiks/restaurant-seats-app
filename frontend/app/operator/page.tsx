"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { apiGet, apiPatch, apiPost } from "@/lib/api";

const OperatorMap = dynamic(() => import("./ui/OperatorMap"), { ssr: false });

type LoginResponse = { token: string };

type MeResponse = {
  user: { id: string; email: string; role: "OPERATOR" | "ADMIN" };
  organization: {
    id: string;
    name: string;
    description: string | null;
    address: string | null;
    lat: number;
    lng: number;
    totalCapacity: number;
    occupiedNow: number;
    telegramUrl: string | null;
    vkUrl: string | null;
    updatedAt: string;
    createdAt: string;
  };
};

function minutesAgo(updatedAtIso: string) {
  const updated = new Date(updatedAtIso).getTime();
  const diffMs = Date.now() - updated;
  return Math.max(0, Math.round(diffMs / 60000));
}

const TOKEN_KEY = "seats_mvp_token";

export default function OperatorPage() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState("operator@demo.local");
  const [password, setPassword] = useState("demo");

  const [me, setMe] = useState<MeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({
    name: "",
    description: "",
    address: "",
    lat: 55.7558,
    lng: 37.6173,
    telegramUrl: "",
    vkUrl: "",
  });

  useEffect(() => {
    const t = localStorage.getItem(TOKEN_KEY);
    if (t) setToken(t);
  }, []);

  useEffect(() => {
    if (me?.organization) {
      setEditData({
        name: me.organization.name,
        description: me.organization.description || "",
        address: me.organization.address || "",
        lat: me.organization.lat,
        lng: me.organization.lng,
        telegramUrl: me.organization.telegramUrl || "",
        vkUrl: me.organization.vkUrl || "",
      });
    }
  }, [me]);

  const authHeaders = useMemo(() => {
    if (!token) return {};
    return { Authorization: `Bearer ${token}` };
  }, [token]);

  const loadMe = useMemo(() => {
    return async () => {
      if (!token) return;
      setBusy(true);
      setError(null);
      try {
        const res = await apiGet<MeResponse>("/operator/me", {
          headers: authHeaders as Record<string, string>,
        });
        setMe(res);
      } catch (e) {
        setMe(null);
        setError(e instanceof Error ? e.message : "Ошибка загрузки профиля");
      } finally {
        setBusy(false);
      }
    };
  }, [token, authHeaders]);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  async function onLogin() {
    setBusy(true);
    setError(null);
    try {
      const res = await apiPost<LoginResponse>("/auth/login", { email, password });
      localStorage.setItem(TOKEN_KEY, res.token);
      setToken(res.token);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка входа");
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setMe(null);
  }

  async function updateLive(patch: { occupiedNow?: number; totalCapacity?: number }) {
    if (!me || !token) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await apiPatch<MeResponse["organization"]>(
        `/operator/orgs/${me.organization.id}/live`,
        patch,
        { headers: authHeaders as Record<string, string> },
      );
      setMe({ ...me, organization: updated });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка обновления");
    } finally {
      setBusy(false);
    }
  }

  async function updateOrg(data: typeof editData) {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      await apiPatch(`/operator/org`, data, { headers: authHeaders as Record<string, string> });
      await loadMe(); // Перезагрузить данные
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось обновить организацию");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <Link className="btn secondary" href="/">
          ← Назад
        </Link>
        <div className="row">
          {token ? (
            <button className="btn secondary" onClick={logout}>
              Выйти
            </button>
          ) : null}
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

      {!token ? (
        <div className="card">
          <h2>Вход оператора</h2>
          <div className="row">
            <label className="field" style={{ flex: 1, minWidth: 240 }}>
              <span className="muted">Email</span>
              <input
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="field" style={{ flex: 1, minWidth: 240 }}>
              <span className="muted">Password</span>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          </div>
          <div style={{ height: 12 }} />
          <button className="btn" disabled={busy} onClick={() => void onLogin()}>
            {busy ? "Входим…" : "Войти"}
          </button>
          <div className="muted" style={{ marginTop: 10 }}>
            Demo: <code>operator@demo.local</code> / <code>password123</code>
          </div>
        </div>
      ) : !me ? (
        <div className="card">
          <b>Загружаем организацию…</b>
          <div className="muted" style={{ marginTop: 8 }}>
            Если токен устарел — выйдите и войдите снова.
          </div>
          <div style={{ marginTop: 12 }}>
            <button className="btn secondary" disabled={busy} onClick={() => void loadMe()}>
              Обновить
            </button>
          </div>
        </div>
      ) : (
        <div className="card">
          <h2>{me.organization.name}</h2>
          {me.organization.address ? (
            <div className="muted">{me.organization.address}</div>
          ) : null}

          <div style={{ height: 12 }} />

          <div className="row">
            <div className="card" style={{ flex: 1, minWidth: 240 }}>
              <div className="muted">Общая вместимость</div>
              <div style={{ fontSize: 28, fontWeight: 800 }}>
                {me.organization.totalCapacity}
              </div>
              <div style={{ marginTop: 8 }} className="row">
                <button
                  className="btn secondary"
                  disabled={busy || me.organization.totalCapacity <= 0}
                  onClick={() =>
                    void updateLive({ totalCapacity: me.organization.totalCapacity - 1 })
                  }
                >
                  −
                </button>
                <button
                  className="btn secondary"
                  disabled={busy}
                  onClick={() =>
                    void updateLive({ totalCapacity: me.organization.totalCapacity + 1 })
                  }
                >
                  +
                </button>
              </div>
            </div>

            <div className="card" style={{ flex: 1, minWidth: 240 }}>
              <div className="muted">Занято сейчас</div>
              <div style={{ fontSize: 28, fontWeight: 800 }}>
                {me.organization.occupiedNow}
              </div>
              <div style={{ marginTop: 8 }} className="row">
                <button
                  className="btn"
                  disabled={busy || me.organization.occupiedNow <= 0}
                  onClick={() =>
                    void updateLive({ occupiedNow: me.organization.occupiedNow - 1 })
                  }
                >
                  −
                </button>
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() =>
                    void updateLive({ occupiedNow: me.organization.occupiedNow + 1 })
                  }
                >
                  +
                </button>
              </div>
            </div>

            <div className="card" style={{ flex: 1, minWidth: 240 }}>
              <div className="muted">Свободно сейчас</div>
              <div style={{ fontSize: 28, fontWeight: 800 }}>
                {Math.max(0, me.organization.totalCapacity - me.organization.occupiedNow)}
              </div>
              <div className="muted" style={{ marginTop: 8 }}>
                Обновлено: {minutesAgo(me.organization.updatedAt)} мин назад
              </div>
            </div>
          </div>

          <div style={{ height: 12 }} />
          <button className="btn secondary" disabled={busy} onClick={() => void loadMe()}>
            {busy ? "…" : "Обновить из сервера"}
          </button>

          <div style={{ height: 24 }} />

          {editing ? (
            <div className="card">
              <h3>Редактировать организацию</h3>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", marginBottom: 4 }}>Название:</label>
                <input
                  type="text"
                  value={editData.name}
                  onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                  style={{ width: "100%", padding: 8, border: "1px solid #ccc", borderRadius: 4 }}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", marginBottom: 4 }}>Описание:</label>
                <textarea
                  value={editData.description}
                  onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                  style={{ width: "100%", padding: 8, border: "1px solid #ccc", borderRadius: 4, minHeight: 60 }}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", marginBottom: 4 }}>Адрес:</label>
                <input
                  type="text"
                  value={editData.address}
                  onChange={(e) => setEditData({ ...editData, address: e.target.value })}
                  style={{ width: "100%", padding: 8, border: "1px solid #ccc", borderRadius: 4 }}
                  placeholder="Москва, Тверская улица, 15"
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", marginBottom: 4 }}>Выберите местоположение на карте:</label>
                <OperatorMap
                  center={{ lat: editData.lat, lng: editData.lng }}
                  onLocationSelect={(lat, lng) => setEditData({ ...editData, lat, lng })}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", marginBottom: 4 }}>Telegram:</label>
                <input
                  type="url"
                  value={editData.telegramUrl}
                  onChange={(e) => setEditData({ ...editData, telegramUrl: e.target.value })}
                  style={{ width: "100%", padding: 8, border: "1px solid #ccc", borderRadius: 4 }}
                  placeholder="https://t.me/username"
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", marginBottom: 4 }}>VK:</label>
                <input
                  type="url"
                  value={editData.vkUrl}
                  onChange={(e) => setEditData({ ...editData, vkUrl: e.target.value })}
                  style={{ width: "100%", padding: 8, border: "1px solid #ccc", borderRadius: 4 }}
                  placeholder="https://vk.com/group"
                />
              </div>

              <div className="row" style={{ gap: 8 }}>
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() => void updateOrg(editData)}
                >
                  {busy ? "…" : "Сохранить"}
                </button>
                <button
                  className="btn secondary"
                  onClick={() => setEditing(false)}
                >
                  Отмена
                </button>
              </div>
            </div>
          ) : (
            <button
              className="btn secondary"
              onClick={() => setEditing(true)}
              style={{ alignSelf: "flex-start" }}
            >
              ✏️ Редактировать организацию
            </button>
          )}
        </div>
      )}
    </main>
  );
}




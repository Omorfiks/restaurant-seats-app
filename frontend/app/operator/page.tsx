"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { apiGet, apiPatch, apiPost } from "@/lib/api";

const OperatorMap = dynamic(() => import("./ui/OperatorMap"), { ssr: false });

type LoginResponse = { token: string };

type RegisterOrgResponse = { token: string; message: string };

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

  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [registerData, setRegisterData] = useState({
    email: "",
    password: "",
    orgName: "",
    orgDescription: "",
    orgAddress: "",
    orgLat: 55.7558,
    orgLng: 37.6173,
    telegramUrl: "",
    vkUrl: "",
    imageUrl: "",
  });

  const [registerErrors, setRegisterErrors] = useState({
    email: "",
    password: "",
    orgName: "",
    orgAddress: "",
    telegramUrl: "",
    vkUrl: "",
    imageUrl: "",
  });

  const [isRegisterFormValid, setIsRegisterFormValid] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    const t = localStorage.getItem(TOKEN_KEY);
    if (t) {
      // Проверяем валидность токена перед установкой
      try {
        const payload = JSON.parse(atob(t.split('.')[1]));
        const isExpired = payload.exp && Date.now() >= payload.exp * 1000;
        if (!isExpired) {
          setToken(t);
        } else {
          localStorage.removeItem(TOKEN_KEY);
        }
      } catch (error) {
        console.warn('Invalid token format, removing:', error);
        localStorage.removeItem(TOKEN_KEY);
      }
    }
  }, []);

  // Начальная валидация формы регистрации
  useEffect(() => {
    const errors = {
      email: validateEmail(registerData.email),
      password: validatePassword(registerData.password),
      orgName: validateOrgName(registerData.orgName),
      orgAddress: validateOrgAddress(registerData.orgAddress),
      telegramUrl: validateUrl(registerData.telegramUrl, "Telegram"),
      vkUrl: validateUrl(registerData.vkUrl, "VK"),
    };
    setRegisterErrors(errors);
    setIsRegisterFormValid(Object.values(errors).every(error => error === ""));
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

  // Функции валидации
  const validateEmail = (email: string): string => {
    if (!email) return "Email обязателен";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return "Неверный формат email";
    return "";
  };

  const validatePassword = (password: string): string => {
    if (!password) return "Пароль обязателен";
    if (password.length < 6) return "Пароль должен содержать минимум 6 символов";
    return "";
  };

  const validateOrgName = (name: string): string => {
    if (!name.trim()) return "Название организации обязательно";
    if (name.trim().length < 2) return "Название должно содержать минимум 2 символа";
    return "";
  };

  const validateOrgAddress = (address: string): string => {
    if (!address.trim()) return "Адрес обязателен";
    if (address.trim().length < 5) return "Адрес должен содержать минимум 5 символов";
    return "";
  };

  const validateUrl = (url: string, fieldName: string): string => {
    if (!url) return ""; // Пустое поле допустимо

    // Более строгая проверка URL с регулярным выражением
    const urlRegex = /^https?:\/\/(www\.)?[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.[a-zA-Z]{2,}(:[0-9]{1,5})?(\/.*)?$/;

    if (!urlRegex.test(url)) {
      return `Неверный формат URL для ${fieldName}`;
    }

    return "";
  };

  // Функция валидации всех полей
  const validateRegisterForm = () => {
    const errors = {
      email: validateEmail(registerData.email),
      password: validatePassword(registerData.password),
      orgName: validateOrgName(registerData.orgName),
      orgAddress: validateOrgAddress(registerData.orgAddress),
      telegramUrl: validateUrl(registerData.telegramUrl, "Telegram"),
      vkUrl: validateUrl(registerData.vkUrl, "VK"),
      imageUrl: (() => {
        if (!registerData.imageUrl) return "";
        if (registerData.imageUrl.startsWith('data:')) return ""; // data URL валиден
        return validateUrl(registerData.imageUrl, "Изображение");
      })(),
    };

    setRegisterErrors(errors);
    const isValid = Object.values(errors).every(error => error === "");
    setIsRegisterFormValid(isValid);
  };

  async function onRegister() {
    if (!isRegisterFormValid) {
      return; // Не отправлять, если есть ошибки
    }

    setBusy(true);
    setError(null);
    try {
      const res = await apiPost<RegisterOrgResponse>("/auth/register-org", registerData);
      localStorage.setItem(TOKEN_KEY, res.token);
      setToken(res.token);
      // Сбросить данные формы после успешной регистрации
      setRegisterData({
        email: "",
        password: "",
        orgName: "",
        orgDescription: "",
        orgAddress: "",
        orgLat: 55.7558,
        orgLng: 37.6173,
        telegramUrl: "",
        vkUrl: "",
        imageUrl: "",
      });
      setRegisterErrors({
        email: "",
        password: "",
        orgName: "",
        orgAddress: "",
        telegramUrl: "",
        vkUrl: "",
        imageUrl: "",
      });
      setImagePreview(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка регистрации");
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setMe(null);
  }

  // Обработчики изменения полей с валидацией
  const handleRegisterFieldChange = (field: string, value: string) => {
    let processedValue = value;

    // Автозаполнение для мессенджеров
    if ((field === "telegramUrl" || field === "vkUrl") && value && !value.startsWith("http")) {
      processedValue = "https://" + value;
    }

    setRegisterData(prev => ({ ...prev, [field]: processedValue }));

    // Валидировать поле при изменении
    let error = "";
    switch (field) {
      case "email":
        error = validateEmail(processedValue);
        break;
      case "password":
        error = validatePassword(processedValue);
        break;
      case "orgName":
        error = validateOrgName(processedValue);
        break;
      case "orgAddress":
        error = validateOrgAddress(processedValue);
        break;
      case "telegramUrl":
        error = validateUrl(processedValue, "Telegram");
        break;
      case "vkUrl":
        error = validateUrl(processedValue, "VK");
        break;
      case "imageUrl":
        // Для URL изображений используем мягкую валидацию
        if (processedValue && !processedValue.startsWith('data:')) {
          // Это URL, проверяем его
          error = processedValue && !validateUrl(processedValue, "Изображение")
            ? "Неверный формат URL изображения"
            : "";
        } else {
          // Это data URL или пустое значение
          error = "";
        }
        break;
    }

    setRegisterErrors(prev => {
      const newErrors = { ...prev, [field]: error };
      // Обновить валидность формы
      const isValid = Object.values(newErrors).every(err => err === "");
      setIsRegisterFormValid(isValid);
      return newErrors;
    });
  };

  // Обработчики drag-n-drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Сначала проверяем файлы (приоритет файлам)
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFileSelect(files[0]);
      return;
    }

    // Если файлов нет, проверяем URL (для изображений из браузера)
    const url = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
    if (url) {
      handleUrlDrop(url.trim());
    }
  };

  const handleUrlDrop = (url: string) => {
    // Проверяем, что это URL на изображение
    if (!url.match(/^https?:\/\//)) {
      setRegisterErrors(prev => ({ ...prev, imageUrl: "Неверный формат URL изображения" }));
      setIsRegisterFormValid(false);
      return;
    }

    // Проверяем, что URL валиден
    const error = validateUrl(url, "Изображение");
    if (error) {
      setRegisterErrors(prev => ({ ...prev, imageUrl: error }));
      setIsRegisterFormValid(false);
      return;
    }

    // Устанавливаем URL и очищаем превью
    setRegisterData(prev => ({ ...prev, imageUrl: url }));
    setImagePreview(url); // Используем сам URL как превью
    setRegisterErrors(prev => ({ ...prev, imageUrl: "" }));
    setIsRegisterFormValid(true);
  };

  const handleFileSelect = (file: File) => {
    // Проверка типа файла
    if (!file.type.startsWith('image/')) {
      setRegisterErrors(prev => ({ ...prev, imageUrl: "Выберите изображение" }));
      setIsRegisterFormValid(false);
      return;
    }

    // Проверка размера (макс 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setRegisterErrors(prev => ({ ...prev, imageUrl: "Изображение слишком большое (макс 5MB)" }));
      setIsRegisterFormValid(false);
      return;
    }

    // Преобразование в base64 для превью
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setImagePreview(result);
      // Сохраняем data URL как imageUrl
      setRegisterData(prev => ({ ...prev, imageUrl: result }));
      setRegisterErrors(prev => ({ ...prev, imageUrl: "" }));

      // Обновляем валидность формы
      setIsRegisterFormValid(true);
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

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
        <>
          {/* Переключатель режимов */}
          <div className="card">
            <div className="row" style={{ marginBottom: 16 }}>
              <button
                className={`btn ${mode === 'login' ? '' : 'secondary'}`}
                onClick={() => setMode('login')}
                style={{ flex: 1, marginRight: 8 }}
              >
                Вход
              </button>
              <button
                className={`btn ${mode === 'register' ? '' : 'secondary'}`}
                onClick={() => setMode('register')}
                style={{ flex: 1 }}
              >
                Регистрация
              </button>
            </div>
          </div>

          {/* Форма входа */}
          {mode === 'login' && (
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
                Demo: <code>operator@demo.local</code> / <code>demo</code>
              </div>
            </div>
          )}

          {/* Форма регистрации */}
          {mode === 'register' && (
        <div className="card">
          <h2>Регистрация организации</h2>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 4 }}>Email:</label>
            <input
              type="email"
              value={registerData.email}
              onChange={(e) => handleRegisterFieldChange("email", e.target.value)}
              style={{
                width: "100%",
                padding: 8,
                border: registerErrors.email ? "1px solid #ff6b6b" : "1px solid #ccc",
                borderRadius: 4
              }}
              placeholder="operator@restaurant.com"
            />
            {registerErrors.email && (
              <div style={{ color: "#ff6b6b", fontSize: 14, marginTop: 4 }}>
                {registerErrors.email}
              </div>
            )}
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 4 }}>Пароль:</label>
            <input
              type="password"
              value={registerData.password}
              onChange={(e) => handleRegisterFieldChange("password", e.target.value)}
              style={{
                width: "100%",
                padding: 8,
                border: registerErrors.password ? "1px solid #ff6b6b" : "1px solid #ccc",
                borderRadius: 4
              }}
              placeholder="Минимум 6 символов"
            />
            {registerErrors.password && (
              <div style={{ color: "#ff6b6b", fontSize: 14, marginTop: 4 }}>
                {registerErrors.password}
              </div>
            )}
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 4 }}>Название организации:</label>
            <input
              type="text"
              value={registerData.orgName}
              onChange={(e) => handleRegisterFieldChange("orgName", e.target.value)}
              style={{
                width: "100%",
                padding: 8,
                border: registerErrors.orgName ? "1px solid #ff6b6b" : "1px solid #ccc",
                borderRadius: 4
              }}
              placeholder="Ресторан 'Уют'"
            />
            {registerErrors.orgName && (
              <div style={{ color: "#ff6b6b", fontSize: 14, marginTop: 4 }}>
                {registerErrors.orgName}
              </div>
            )}
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 4 }}>Описание (опционально):</label>
            <textarea
              value={registerData.orgDescription}
              onChange={(e) => setRegisterData({...registerData, orgDescription: e.target.value})}
              style={{ width: "100%", padding: 8, border: "1px solid #ccc", borderRadius: 4, minHeight: 60 }}
              placeholder="Краткое описание вашего заведения"
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 4 }}>Адрес:</label>
            <input
              type="text"
              value={registerData.orgAddress}
              onChange={(e) => handleRegisterFieldChange("orgAddress", e.target.value)}
              style={{
                width: "100%",
                padding: 8,
                border: registerErrors.orgAddress ? "1px solid #ff6b6b" : "1px solid #ccc",
                borderRadius: 4
              }}
              placeholder="Москва, Тверская улица, 15"
            />
            {registerErrors.orgAddress && (
              <div style={{ color: "#ff6b6b", fontSize: 14, marginTop: 4 }}>
                {registerErrors.orgAddress}
              </div>
            )}
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 4 }}>Выберите местоположение на карте:</label>
            <OperatorMap
              center={{ lat: registerData.orgLat, lng: registerData.orgLng }}
              onLocationSelect={(lat, lng) => setRegisterData({...registerData, orgLat: lat, orgLng: lng})}
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 4 }}>Telegram (опционально):</label>
            <input
              type="url"
              value={registerData.telegramUrl}
              onChange={(e) => handleRegisterFieldChange("telegramUrl", e.target.value)}
              style={{
                width: "100%",
                padding: 8,
                border: registerErrors.telegramUrl ? "1px solid #ff6b6b" : "1px solid #ccc",
                borderRadius: 4
              }}
              placeholder="https://t.me/username"
            />
            {registerErrors.telegramUrl && (
              <div style={{ color: "#ff6b6b", fontSize: 14, marginTop: 4 }}>
                {registerErrors.telegramUrl}
              </div>
            )}
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 4 }}>VK (опционально):</label>
            <input
              type="url"
              value={registerData.vkUrl}
              onChange={(e) => handleRegisterFieldChange("vkUrl", e.target.value)}
              style={{
                width: "100%",
                padding: 8,
                border: registerErrors.vkUrl ? "1px solid #ff6b6b" : "1px solid #ccc",
                borderRadius: 4
              }}
              placeholder="https://vk.com/group"
            />
            {registerErrors.vkUrl && (
              <div style={{ color: "#ff6b6b", fontSize: 14, marginTop: 4 }}>
                {registerErrors.vkUrl}
              </div>
            )}
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 4 }}>Изображение организации (опционально):</label>

            {/* Drag-n-drop область */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              style={{
                border: registerErrors.imageUrl ? "2px dashed #ff6b6b" : "2px dashed #ccc",
                borderRadius: 4,
                padding: 20,
                textAlign: "center",
                backgroundColor: "#f9f9f9",
                cursor: "pointer",
                marginBottom: 8,
              }}
              onClick={() => document.getElementById('image-file-input')?.click()}
            >
              {imagePreview ? (
                <div>
                  <img
                    src={imagePreview}
                    alt="Превью"
                    style={{ maxWidth: "100%", maxHeight: 150, borderRadius: 4 }}
                    onError={() => {
                      // Если изображение не загружается, показываем ошибку
                      setRegisterErrors(prev => ({ ...prev, imageUrl: "Не удалось загрузить изображение по URL" }));
                      setImagePreview(null);
                    }}
                  />
                  <div style={{ marginTop: 8, color: "#666" }}>
                    {registerData.imageUrl.startsWith('data:') ? 'Из файла' : 'Из URL'}
                    <br />
                    Нажмите для выбора другого изображения
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ fontSize: 24, marginBottom: 8 }}>📸</div>
                  <div>Перетащите изображение сюда или нажмите для выбора</div>
                  <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>
                    Или перетащите ссылку на изображение из браузера
                  </div>
                  <div style={{ fontSize: 12, color: "#666", marginTop: 2 }}>
                    Максимальный размер файла: 5MB
                  </div>
                </div>
              )}
            </div>

            {/* Скрытый input для выбора файла */}
            <input
              id="image-file-input"
              type="file"
              accept="image/*"
              onChange={handleFileInputChange}
              style={{ display: 'none' }}
            />

            {/* Альтернативный ввод URL */}
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 12, color: "#666", marginBottom: 4 }}>
                Или введите URL изображения:
              </div>
              <input
                type="url"
                value={registerData.imageUrl.startsWith('data:') ? '' : registerData.imageUrl}
                onChange={(e) => handleRegisterFieldChange("imageUrl", e.target.value)}
                style={{
                  width: "100%",
                  padding: 8,
                  border: registerErrors.imageUrl ? "1px solid #ff6b6b" : "1px solid #ccc",
                  borderRadius: 4
                }}
                placeholder="https://example.com/image.jpg"
              />
            </div>

            {registerErrors.imageUrl && (
              <div style={{ color: "#ff6b6b", fontSize: 14, marginTop: 4 }}>
                {registerErrors.imageUrl}
              </div>
            )}
          </div>

          <div className="row" style={{ gap: 8 }}>
            <button
              className="btn"
              disabled={busy || !isRegisterFormValid}
              onClick={() => void onRegister()}
            >
              {busy ? "Регистрируем…" : "Зарегистрировать"}
            </button>
            <button
              className="btn secondary"
              onClick={() => setMode('login')}
            >
              Вход в существующий аккаунт
            </button>
          </div>
        </div>
          )}
        </>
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




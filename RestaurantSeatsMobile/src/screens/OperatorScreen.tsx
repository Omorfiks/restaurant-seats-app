import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { apiGet, apiPost, apiPatch } from '../services/api';
import { minutesAgo } from '../utils/helpers';
import type {
  LoginResponse,
  RegisterOrgResponse,
  MeResponse,
} from '../types/api';

const TOKEN_KEY = 'seats_mvp_token';

export const OperatorScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('operator@demo.local');
  const [password, setPassword] = useState('demo');
  const [me, setMe] = useState<MeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [editing, setEditing] = useState(false);

  const [registerData, setRegisterData] = useState({
    email: '',
    password: '',
    orgName: '',
    orgDescription: '',
    orgAddress: '',
    orgLat: 55.7558,
    orgLng: 37.6173,
    telegramUrl: '',
    vkUrl: '',
    imageUrl: '',
  });

  const [editData, setEditData] = useState({
    name: '',
    description: '',
    address: '',
    lat: 55.7558,
    lng: 37.6173,
    telegramUrl: '',
    vkUrl: '',
  });

  const [registerErrors, setRegisterErrors] = useState({
    email: '',
    password: '',
    orgName: '',
    orgAddress: '',
    telegramUrl: '',
    vkUrl: '',
    imageUrl: '',
  });

  const [isRegisterFormValid, setIsRegisterFormValid] = useState(false);

  useEffect(() => {
    const loadToken = async () => {
      const t = await AsyncStorage.getItem(TOKEN_KEY);
      if (t) {
        try {
          const payload = JSON.parse(atob(t.split('.')[1]));
          const isExpired = payload.exp && Date.now() >= payload.exp * 1000;
          if (!isExpired) {
            setToken(t);
          } else {
            await AsyncStorage.removeItem(TOKEN_KEY);
          }
        } catch (error) {
          console.warn('Invalid token format, removing:', error);
          await AsyncStorage.removeItem(TOKEN_KEY);
        }
      }
    };
    loadToken();
  }, []);

  useEffect(() => {
    if (me?.organization) {
      setEditData({
        name: me.organization.name,
        description: me.organization.description || '',
        address: me.organization.address || '',
        lat: me.organization.lat,
        lng: me.organization.lng,
        telegramUrl: me.organization.telegramUrl || '',
        vkUrl: me.organization.vkUrl || '',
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
        const res = await apiGet<MeResponse>('/operator/me', {
          headers: authHeaders as Record<string, string>,
        });
        setMe(res);
      } catch (e) {
        setMe(null);
        setError(e instanceof Error ? e.message : 'Ошибка загрузки профиля');
      } finally {
        setBusy(false);
      }
    };
  }, [token, authHeaders]);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const validateEmail = (email: string): string => {
    if (!email) return 'Email обязателен';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return 'Неверный формат email';
    return '';
  };

  const validatePassword = (password: string): string => {
    if (!password) return 'Пароль обязателен';
    if (password.length < 6) return 'Пароль должен содержать минимум 6 символов';
    return '';
  };

  const validateOrgName = (name: string): string => {
    if (!name.trim()) return 'Название организации обязательно';
    if (name.trim().length < 2) return 'Название должно содержать минимум 2 символа';
    return '';
  };

  const validateOrgAddress = (address: string): string => {
    if (!address.trim()) return 'Адрес обязателен';
    if (address.trim().length < 5) return 'Адрес должен содержать минимум 5 символов';
    return '';
  };

  const validateUrl = (url: string): string => {
    if (!url) return '';
    const urlRegex = /^https?:\/\/(www\.)?[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.[a-zA-Z]{2,}(:[0-9]{1,5})?(\/.*)?$/;
    if (!urlRegex.test(url)) return 'Неверный формат URL';
    return '';
  };

  const handleRegisterFieldChange = (field: string, value: string) => {
    let processedValue = value;
    if ((field === 'telegramUrl' || field === 'vkUrl') && value && !value.startsWith('http')) {
      processedValue = 'https://' + value;
    }

    setRegisterData((prev) => ({ ...prev, [field]: processedValue }));

    let error = '';
    switch (field) {
      case 'email':
        error = validateEmail(processedValue);
        break;
      case 'password':
        error = validatePassword(processedValue);
        break;
      case 'orgName':
        error = validateOrgName(processedValue);
        break;
      case 'orgAddress':
        error = validateOrgAddress(processedValue);
        break;
      case 'telegramUrl':
      case 'vkUrl':
        error = validateUrl(processedValue);
        break;
    }

    setRegisterErrors((prev) => {
      const newErrors = { ...prev, [field]: error };
      const isValid = Object.values(newErrors).every((err) => err === '');
      setIsRegisterFormValid(isValid);
      return newErrors;
    });
  };

  const onLogin = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiPost<LoginResponse>('/auth/login', { email, password });
      await AsyncStorage.setItem(TOKEN_KEY, res.token);
      setToken(res.token);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка входа');
    } finally {
      setBusy(false);
    }
  };

  const onRegister = async () => {
    if (!isRegisterFormValid) return;

    setBusy(true);
    setError(null);
    try {
      const res = await apiPost<RegisterOrgResponse>('/auth/register-org', registerData);
      await AsyncStorage.setItem(TOKEN_KEY, res.token);
      setToken(res.token);
      setRegisterData({
        email: '',
        password: '',
        orgName: '',
        orgDescription: '',
        orgAddress: '',
        orgLat: 55.7558,
        orgLng: 37.6173,
        telegramUrl: '',
        vkUrl: '',
        imageUrl: '',
      });
      setRegisterErrors({
        email: '',
        password: '',
        orgName: '',
        orgAddress: '',
        telegramUrl: '',
        vkUrl: '',
        imageUrl: '',
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка регистрации');
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await AsyncStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setMe(null);
  };

  const updateLive = async (patch: { occupiedNow?: number; totalCapacity?: number }) => {
    if (!me || !token) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await apiPatch<MeResponse['organization']>(
        `/operator/orgs/${me.organization.id}/live`,
        patch,
        { headers: authHeaders as Record<string, string> }
      );
      setMe({ ...me, organization: updated });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка обновления');
    } finally {
      setBusy(false);
    }
  };

  const updateOrg = async (data: typeof editData) => {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      await apiPatch('/operator/org', data, {
        headers: authHeaders as Record<string, string>,
      });
      await loadMe();
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось обновить организацию');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Button
          title="← Назад"
          onPress={() => navigation.goBack()}
          variant="secondary"
          style={styles.backButton}
        />
        {token && (
          <Button title="Выйти" onPress={logout} variant="secondary" style={styles.logoutButton} />
        )}
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {error && (
          <Card style={styles.errorCard}>
            <Text style={styles.errorTitle}>Ошибка</Text>
            <Text style={styles.errorText}>{error}</Text>
          </Card>
        )}

        {!token ? (
          <>
            <Card style={styles.modeCard}>
              <View style={styles.modeButtons}>
                <TouchableOpacity
                  style={[styles.modeButton, mode === 'login' && styles.modeButtonActive]}
                  onPress={() => setMode('login')}
                >
                  <Text
                    style={[
                      styles.modeButtonText,
                      mode === 'login' && styles.modeButtonTextActive,
                    ]}
                  >
                    Вход
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modeButton, mode === 'register' && styles.modeButtonActive]}
                  onPress={() => setMode('register')}
                >
                  <Text
                    style={[
                      styles.modeButtonText,
                      mode === 'register' && styles.modeButtonTextActive,
                    ]}
                  >
                    Регистрация
                  </Text>
                </TouchableOpacity>
              </View>
            </Card>

            {mode === 'login' && (
              <Card>
                <Text style={styles.formTitle}>Вход оператора</Text>
                <Input
                  label="Email"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <Input
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
                <Button
                  title={busy ? 'Входим…' : 'Войти'}
                  onPress={onLogin}
                  disabled={busy}
                  loading={busy}
                />
                <Text style={styles.demoText}>
                  Demo: operator@demo.local / demo
                </Text>
              </Card>
            )}

            {mode === 'register' && (
              <Card>
                <Text style={styles.formTitle}>Регистрация организации</Text>
                <Input
                  label="Email"
                  value={registerData.email}
                  onChangeText={(v) => handleRegisterFieldChange('email', v)}
                  error={registerErrors.email}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <Input
                  label="Пароль"
                  value={registerData.password}
                  onChangeText={(v) => handleRegisterFieldChange('password', v)}
                  error={registerErrors.password}
                  secureTextEntry
                />
                <Input
                  label="Название организации"
                  value={registerData.orgName}
                  onChangeText={(v) => handleRegisterFieldChange('orgName', v)}
                  error={registerErrors.orgName}
                />
                <Input
                  label="Описание (опционально)"
                  value={registerData.orgDescription}
                  onChangeText={(v) =>
                    setRegisterData({ ...registerData, orgDescription: v })
                  }
                  multiline
                  numberOfLines={3}
                />
                <Input
                  label="Адрес"
                  value={registerData.orgAddress}
                  onChangeText={(v) => handleRegisterFieldChange('orgAddress', v)}
                  error={registerErrors.orgAddress}
                />
                <View style={styles.mapContainer}>
                  <Text style={styles.mapLabel}>Выберите местоположение на карте:</Text>
                  <MapView
                    provider={PROVIDER_GOOGLE}
                    style={styles.map}
                    initialRegion={{
                      latitude: registerData.orgLat,
                      longitude: registerData.orgLng,
                      latitudeDelta: 0.01,
                      longitudeDelta: 0.01,
                    }}
                    onPress={(e) => {
                      const { latitude, longitude } = e.nativeEvent.coordinate;
                      setRegisterData({
                        ...registerData,
                        orgLat: latitude,
                        orgLng: longitude,
                      });
                    }}
                  >
                    <Marker
                      coordinate={{
                        latitude: registerData.orgLat,
                        longitude: registerData.orgLng,
                      }}
                    />
                  </MapView>
                </View>
                <Input
                  label="Telegram (опционально)"
                  value={registerData.telegramUrl}
                  onChangeText={(v) => handleRegisterFieldChange('telegramUrl', v)}
                  error={registerErrors.telegramUrl}
                  keyboardType="url"
                  autoCapitalize="none"
                />
                <Input
                  label="VK (опционально)"
                  value={registerData.vkUrl}
                  onChangeText={(v) => handleRegisterFieldChange('vkUrl', v)}
                  error={registerErrors.vkUrl}
                  keyboardType="url"
                  autoCapitalize="none"
                />
                <Button
                  title={busy ? 'Регистрируем…' : 'Зарегистрировать'}
                  onPress={onRegister}
                  disabled={busy || !isRegisterFormValid}
                  loading={busy}
                />
              </Card>
            )}
          </>
        ) : !me ? (
          <Card>
            <Text style={styles.loadingTitle}>Загружаем организацию…</Text>
            <Text style={styles.loadingText}>
              Если токен устарел — выйдите и войдите снова.
            </Text>
            <Button
              title="Обновить"
              onPress={loadMe}
              disabled={busy}
              variant="secondary"
              style={styles.updateButton}
            />
          </Card>
        ) : (
          <Card>
            <Text style={styles.orgTitle}>{me.organization.name}</Text>
            {me.organization.address && (
              <Text style={styles.orgAddress}>{me.organization.address}</Text>
            )}

            <View style={styles.statsContainer}>
              <Card style={styles.statCard}>
                <Text style={styles.statLabel}>Общая вместимость</Text>
                <Text style={styles.statValue}>{me.organization.totalCapacity}</Text>
                <View style={styles.statButtons}>
                  <Button
                    title="−"
                    onPress={() =>
                      updateLive({ totalCapacity: me.organization.totalCapacity - 1 })
                    }
                    disabled={busy || me.organization.totalCapacity <= 0}
                    variant="secondary"
                    style={styles.statButton}
                  />
                  <Button
                    title="+"
                    onPress={() =>
                      updateLive({ totalCapacity: me.organization.totalCapacity + 1 })
                    }
                    disabled={busy}
                    variant="secondary"
                    style={styles.statButton}
                  />
                </View>
              </Card>

              <Card style={styles.statCard}>
                <Text style={styles.statLabel}>Занято сейчас</Text>
                <Text style={styles.statValue}>{me.organization.occupiedNow}</Text>
                <View style={styles.statButtons}>
                  <Button
                    title="−"
                    onPress={() =>
                      updateLive({ occupiedNow: me.organization.occupiedNow - 1 })
                    }
                    disabled={busy || me.organization.occupiedNow <= 0}
                    style={styles.statButton}
                  />
                  <Button
                    title="+"
                    onPress={() =>
                      updateLive({ occupiedNow: me.organization.occupiedNow + 1 })
                    }
                    disabled={busy}
                    style={styles.statButton}
                  />
                </View>
              </Card>

              <Card style={styles.statCard}>
                <Text style={styles.statLabel}>Свободно сейчас</Text>
                <Text style={styles.statValue}>
                  {Math.max(0, me.organization.totalCapacity - me.organization.occupiedNow)}
                </Text>
                <Text style={styles.statUpdated}>
                  Обновлено: {minutesAgo(me.organization.updatedAt)} мин назад
                </Text>
              </Card>
            </View>

            <Button
              title={busy ? '…' : 'Обновить из сервера'}
              onPress={loadMe}
              disabled={busy}
              variant="secondary"
              style={styles.updateButton}
            />

            {editing ? (
              <Card style={styles.editCard}>
                <Text style={styles.editTitle}>Редактировать организацию</Text>
                <Input
                  label="Название"
                  value={editData.name}
                  onChangeText={(v) => setEditData({ ...editData, name: v })}
                />
                <Input
                  label="Описание"
                  value={editData.description}
                  onChangeText={(v) => setEditData({ ...editData, description: v })}
                  multiline
                  numberOfLines={3}
                />
                <Input
                  label="Адрес"
                  value={editData.address}
                  onChangeText={(v) => setEditData({ ...editData, address: v })}
                />
                <View style={styles.mapContainer}>
                  <Text style={styles.mapLabel}>Выберите местоположение на карте:</Text>
                  <MapView
                    provider={PROVIDER_GOOGLE}
                    style={styles.map}
                    initialRegion={{
                      latitude: editData.lat,
                      longitude: editData.lng,
                      latitudeDelta: 0.01,
                      longitudeDelta: 0.01,
                    }}
                    onPress={(e) => {
                      const { latitude, longitude } = e.nativeEvent.coordinate;
                      setEditData({ ...editData, lat: latitude, lng: longitude });
                    }}
                  >
                    <Marker
                      coordinate={{
                        latitude: editData.lat,
                        longitude: editData.lng,
                      }}
                    />
                  </MapView>
                </View>
                <Input
                  label="Telegram"
                  value={editData.telegramUrl}
                  onChangeText={(v) => setEditData({ ...editData, telegramUrl: v })}
                  keyboardType="url"
                  autoCapitalize="none"
                />
                <Input
                  label="VK"
                  value={editData.vkUrl}
                  onChangeText={(v) => setEditData({ ...editData, vkUrl: v })}
                  keyboardType="url"
                  autoCapitalize="none"
                />
                <View style={styles.editButtons}>
                  <Button
                    title={busy ? '…' : 'Сохранить'}
                    onPress={() => updateOrg(editData)}
                    disabled={busy}
                    loading={busy}
                    style={styles.editButton}
                  />
                  <Button
                    title="Отмена"
                    onPress={() => setEditing(false)}
                    variant="secondary"
                    style={styles.editButton}
                  />
                </View>
              </Card>
            ) : (
              <Button
                title="✏️ Редактировать организацию"
                onPress={() => setEditing(true)}
                variant="secondary"
                style={styles.editButton}
              />
            )}
          </Card>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    minWidth: 80,
  },
  logoutButton: {
    minWidth: 80,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  errorCard: {
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
    color: '#111827',
  },
  errorText: {
    fontSize: 14,
    color: '#6b7280',
  },
  modeCard: {
    marginBottom: 16,
  },
  modeButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  modeButtonActive: {
    backgroundColor: '#111827',
  },
  modeButtonText: {
    fontSize: 16,
    color: '#111827',
  },
  modeButtonTextActive: {
    color: '#fff',
  },
  formTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
    color: '#111827',
  },
  demoText: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 10,
  },
  mapContainer: {
    marginBottom: 16,
  },
  mapLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  map: {
    height: 200,
    borderRadius: 8,
  },
  orgTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
    color: '#111827',
  },
  orgAddress: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  statsContainer: {
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    marginBottom: 0,
  },
  statLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
  },
  statButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  statButton: {
    flex: 1,
  },
  statUpdated: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 8,
  },
  updateButton: {
    marginTop: 12,
  },
  editCard: {
    marginTop: 24,
  },
  editTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    color: '#111827',
  },
  editButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  editButton: {
    flex: 1,
  },
  loadingTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
    color: '#111827',
  },
  loadingText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
  },
});



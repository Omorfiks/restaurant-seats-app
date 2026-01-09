import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Linking,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import Geolocation from 'react-native-geolocation-service';
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { Platform } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { apiGet } from '../services/api';
import { minutesAgo, getMarkerColor } from '../utils/helpers';
import type { OrgListItem, Geo } from '../types/api';

export const ClientScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [geo, setGeo] = useState<Geo | null>(null);
  const [items, setItems] = useState<OrgListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [manualLocation, setManualLocation] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState<OrgListItem | null>(null);

  const radiusMeters = 5000;

  const requestLocationPermission = async () => {
    const permission = Platform.OS === 'ios' 
      ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE
      : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

    const result = await request(permission);
    return result === RESULTS.GRANTED;
  };

  const detectLocationByIP = async (): Promise<Geo | null> => {
    try {
      const response = await fetch('https://ipapi.co/json/');
      const data = await response.json();
      return { lat: data.latitude, lng: data.longitude };
    } catch (error) {
      console.warn('IP geolocation failed:', error);
      return null;
    }
  };

  const geocodeAddress = async (address: string): Promise<Geo | null> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`
      );
      const data = await response.json();
      if (data && data.length > 0) {
        return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
      }
    } catch (error) {
      console.warn('Geocoding failed:', error);
    }
    return null;
  };

  const requestGeolocation = async () => {
    const hasPermission = await requestLocationPermission();
    
    if (!hasPermission) {
      const ipLocation = await detectLocationByIP();
      if (ipLocation) {
        setGeo(ipLocation);
        setError('Местоположение определено приблизительно по IP-адресу. Для большей точности разрешите доступ к геолокации.');
        setShowManualInput(false);
        return;
      }
      setError('Не удалось определить местоположение. Вы можете ввести адрес вручную или разрешить доступ к геолокации.');
      setShowManualInput(true);
      return;
    }

    Geolocation.getCurrentPosition(
      (position) => {
        setGeo({ lat: position.coords.latitude, lng: position.coords.longitude });
        setError(null);
        setShowManualInput(false);
      },
      async (err) => {
        console.warn('Geolocation error:', err);
        const ipLocation = await detectLocationByIP();
        if (ipLocation) {
          setGeo(ipLocation);
          setError('Местоположение определено приблизительно по IP-адресу.');
          setShowManualInput(false);
        } else {
          setError('Не удалось определить местоположение. Вы можете ввести адрес вручную.');
          setShowManualInput(true);
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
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
          `/orgs/nearby?lat=${encodeURIComponent(g.lat)}&lng=${encodeURIComponent(g.lng)}&radiusMeters=${radiusMeters}`
        );
        setItems(res.items);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Ошибка загрузки организаций');
      } finally {
        setLoading(false);
      }
    };
  }, []);

  useEffect(() => {
    if (!geo) return;
    fetchNearby(geo);
    const interval = setInterval(() => fetchNearby(geo), 15000);
    return () => clearInterval(interval);
  }, [geo, fetchNearby]);

  const openUrl = (url: string) => {
    Linking.openURL(url).catch(() => {
      Alert.alert('Ошибка', 'Не удалось открыть ссылку');
    });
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
        <Text style={styles.headerText}>
          {loading ? 'Обновляем…' : `Рядом: ${items.length}`}
        </Text>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {error && (
          <Card style={styles.errorCard}>
            <Text style={styles.errorTitle}>Ошибка</Text>
            <Text style={styles.errorText}>{error}</Text>
            {showManualInput && (
              <View style={styles.manualInput}>
                <Text style={styles.manualLabel}>Введите ваш адрес:</Text>
                <Input
                  value={manualLocation}
                  onChangeText={setManualLocation}
                  placeholder="Москва, Тверская улица, 1"
                  style={styles.input}
                />
                <Button
                  title={loading ? 'Поиск...' : 'Найти'}
                  onPress={handleManualLocationSubmit}
                  disabled={loading || !manualLocation.trim()}
                  style={styles.findButton}
                />
                <Button
                  title="Попробовать геолокацию снова"
                  onPress={requestGeolocation}
                  variant="secondary"
                  style={styles.geoButton}
                />
              </View>
            )}
          </Card>
        )}

        {!geo ? (
          <Card>
            <Text style={styles.loadingTitle}>Определяем местоположение…</Text>
            <Text style={styles.loadingText}>
              Если приложение спросит разрешение — нажмите "Разрешить".
            </Text>
          </Card>
        ) : (
          <>
            <View style={styles.mapContainer}>
              <MapView
                provider={PROVIDER_GOOGLE}
                style={styles.map}
                initialRegion={{
                  latitude: geo.lat,
                  longitude: geo.lng,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
                showsUserLocation
                showsMyLocationButton
              >
                {items.map((org) => {
                  const color = getMarkerColor(org.freeNow, org.totalCapacity);
                  return (
                    <Marker
                      key={org.id}
                      coordinate={{ latitude: org.lat, longitude: org.lng }}
                      pinColor={color}
                      onPress={() => setSelectedOrg(org)}
                    />
                  );
                })}
              </MapView>
            </View>

            {selectedOrg && (
              <Card style={styles.orgCard}>
                {selectedOrg.imageUrl && (
                  <View style={styles.imageContainer}>
                    <Image
                      source={{ uri: selectedOrg.imageUrl }}
                      style={styles.image}
                      resizeMode="cover"
                    />
                  </View>
                )}
                <Text style={styles.orgName}>{selectedOrg.name}</Text>
                {selectedOrg.address && (
                  <Text style={styles.orgAddress}>{selectedOrg.address}</Text>
                )}
                <View style={styles.orgInfo}>
                  <Text style={styles.orgInfoText}>
                    Свободно сейчас:{' '}
                    <Text
                      style={[
                        styles.orgInfoValue,
                        {
                          color:
                            selectedOrg.freeNow === 0
                              ? '#dc3545'
                              : selectedOrg.freeNow <= 2
                              ? '#ffc107'
                              : '#28a745',
                        },
                      ]}
                    >
                      {selectedOrg.freeNow}
                    </Text>{' '}
                    / {selectedOrg.totalCapacity}
                  </Text>
                  <Text style={styles.orgInfoText}>
                    Обновлено: {minutesAgo(selectedOrg.updatedAt)} мин назад
                  </Text>
                  <Text style={styles.orgInfoText}>
                    Расстояние: ~{selectedOrg.distanceMeters} м
                  </Text>
                </View>
                <View style={styles.orgButtons}>
                  {selectedOrg.telegramUrl && (
                    <Button
                      title="Telegram"
                      onPress={() => openUrl(selectedOrg.telegramUrl!)}
                      style={styles.orgButton}
                    />
                  )}
                  {selectedOrg.vkUrl && (
                    <Button
                      title="VK"
                      onPress={() => openUrl(selectedOrg.vkUrl!)}
                      variant="secondary"
                      style={styles.orgButton}
                    />
                  )}
                </View>
                <Button
                  title="Закрыть"
                  onPress={() => setSelectedOrg(null)}
                  variant="secondary"
                  style={styles.closeButton}
                />
              </Card>
            )}

            <Text style={styles.footer}>
              Обновление каждые ~15 секунд. Статус "свободно" считается как{' '}
              <Text style={styles.code}>total - occupied</Text>.
            </Text>
          </>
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
  headerText: {
    fontSize: 14,
    color: '#6b7280',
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
    marginBottom: 16,
  },
  manualInput: {
    marginTop: 16,
  },
  manualLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  input: {
    marginBottom: 8,
  },
  findButton: {
    marginBottom: 8,
  },
  geoButton: {
    width: '100%',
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
  },
  mapContainer: {
    height: 400,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  map: {
    flex: 1,
  },
  orgCard: {
    marginBottom: 16,
  },
  imageContainer: {
    height: 120,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 12,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  orgName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
    color: '#111827',
  },
  orgAddress: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
  },
  orgInfo: {
    marginBottom: 12,
  },
  orgInfoText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  orgInfoValue: {
    fontWeight: '700',
  },
  orgButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  orgButton: {
    flex: 1,
  },
  closeButton: {
    width: '100%',
  },
  footer: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
  },
  code: {
    fontFamily: 'monospace',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 4,
    borderRadius: 4,
  },
});



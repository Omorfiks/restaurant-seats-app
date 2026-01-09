import L from "leaflet";

// Утилиты для работы с картой
export function minutesAgo(updatedAtIso: string) {
  const updated = new Date(updatedAtIso).getTime();
  const diffMs = Date.now() - updated;
  const mins = Math.max(0, Math.round(diffMs / 60000));
  return mins;
}

// Создание цветных иконок маркеров
export const createColoredIcon = (color: string) => {
  return new L.Icon({
    iconUrl: `data:image/svg+xml;base64,${btoa(`
      <svg width="25" height="41" viewBox="0 0 25 41" xmlns="http://www.w3.org/2000/svg">
        <path d="M12.5 0C5.596 0 0 5.596 0 12.5c0 12.5 12.5 28.5 12.5 28.5s12.5-16 12.5-28.5C25 5.596 19.404 0 12.5 0z"
              fill="${color}" stroke="#fff" stroke-width="2"/>
        <circle cx="12.5" cy="12.5" r="5" fill="#fff"/>
      </svg>
    `)}`,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
  });
};

// Получение цвета маркера в зависимости от свободных мест
export const getMarkerColor = (freeNow: number, totalCapacity: number): string => {
  if (freeNow === 0) return '#dc3545'; // Красный - нет мест
  if (freeNow <= 2 && totalCapacity > 2) return '#ffc107'; // Желтый - мало мест
  return '#28a745'; // Зеленый - есть места
};

// Кэш иконок для производительности
const iconCache: { [key: string]: L.Icon } = {};

export const getMarkerIcon = (freeNow: number, totalCapacity: number): L.Icon => {
  const color = getMarkerColor(freeNow, totalCapacity);
  const cacheKey = color;

  if (!iconCache[cacheKey]) {
    iconCache[cacheKey] = createColoredIcon(color);
  }

  return iconCache[cacheKey];
};




















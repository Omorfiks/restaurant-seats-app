export function minutesAgo(updatedAtIso: string): number {
  const updated = new Date(updatedAtIso).getTime();
  const diffMs = Date.now() - updated;
  return Math.max(0, Math.round(diffMs / 60000));
}

export function getMarkerColor(freeNow: number, totalCapacity: number): string {
  if (freeNow === 0) return '#dc3545'; // Красный - нет мест
  if (freeNow <= 2 && totalCapacity > 2) return '#ffc107'; // Желтый - мало мест
  return '#28a745'; // Зеленый - есть места
}



const viewingModes = [
  { id: "cinema", label: "Кино 2,40:1", description: "Для фильмов с чёрными полосами сверху и снизу" },
  { id: "fill", label: "Заполнить экран", description: "Заполняет экран с обрезкой краёв кадра" },
  { id: "original", label: "Оригинал", description: "Показывает кадр как в обычном плеере VK" }
];

const defaultMode = viewingModes[0].id;

function normalizeMode(value) {
  return viewingModes.some((mode) => mode.id === value) ? value : defaultMode;
}

const COMPARE_STORAGE_KEY = "plotsfinder_compare";
const COMPARE_UPDATED_EVENT = "plotsfinder:compare-updated";
const MAX_COMPARE_ITEMS = 3;

const sanitizeCompareIds = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.length > 0);
};

export const getCompareIds = (): string[] => {
  try {
    const raw = localStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeCompareIds(JSON.parse(raw));
  } catch {
    return [];
  }
};

export const setCompareIds = (ids: string[]) => {
  const next = sanitizeCompareIds(ids).slice(0, MAX_COMPARE_ITEMS);
  localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(COMPARE_UPDATED_EVENT, { detail: next }));
  return next;
};

export const toggleCompareId = (id: string) => {
  const current = getCompareIds();
  if (current.includes(id)) {
    return { ids: setCompareIds(current.filter((item) => item !== id)), added: false, limitReached: false };
  }
  if (current.length >= MAX_COMPARE_ITEMS) {
    return { ids: current, added: false, limitReached: true };
  }
  return { ids: setCompareIds([...current, id]), added: true, limitReached: false };
};

export const clearCompareIds = () => setCompareIds([]);
export const getCompareUpdatedEventName = () => COMPARE_UPDATED_EVENT;
export const getCompareLimit = () => MAX_COMPARE_ITEMS;

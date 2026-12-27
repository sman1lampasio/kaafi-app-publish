import { useCallback, useEffect, useState } from 'react';

const FAVORITES_KEY = 'lokaapp-favorites';
const RECENT_KEY = 'lokaapp-recent';
const MAX_RECENT = 6;

function readStringArray(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function useLocalBookmarks() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => readStringArray(FAVORITES_KEY));
  const [recentIds, setRecentIds] = useState<string[]>(() => readStringArray(RECENT_KEY));

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(recentIds));
    } catch {
      // Ignore storage errors
    }
  }, [recentIds]);

  const toggleFavorite = useCallback((appId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(appId) ? prev.filter((id) => id !== appId) : [appId, ...prev],
    );
  }, []);

  const recordRecent = useCallback((appId: string) => {
    setRecentIds((prev) => [appId, ...prev.filter((id) => id !== appId)].slice(0, MAX_RECENT));
  }, []);

  const isFavorite = useCallback(
    (appId: string) => favoriteIds.includes(appId),
    [favoriteIds],
  );

  const clearRecent = useCallback(() => {
    setRecentIds([]);
  }, []);

  return {
    favoriteIds,
    recentIds,
    toggleFavorite,
    recordRecent,
    isFavorite,
    clearRecent,
  };
}

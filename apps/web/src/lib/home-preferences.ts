export interface HomePreferences {
  version: 1;
  view: 'cards' | 'list';
  favorites: string[];
}
export const defaultHomePreferences = (): HomePreferences => ({
  version: 1,
  view: 'cards',
  favorites: [],
});
export const homePreferenceKey = (institution: string, user: string) =>
  `auluniva.home.v1:${encodeURIComponent(institution)}:${encodeURIComponent(user)}`;
export function parseHomePreferences(raw: string | null): HomePreferences {
  try {
    if (!raw || raw.length > 5000) return defaultHomePreferences();
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value))
      return defaultHomePreferences();
    const v = value as Partial<HomePreferences>;
    if (
      v.version !== 1 ||
      !['cards', 'list'].includes(v.view ?? '') ||
      !Array.isArray(v.favorites) ||
      v.favorites.length > 100 ||
      !v.favorites.every(
        (id) => typeof id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id),
      )
    )
      return defaultHomePreferences();
    return {
      version: 1,
      view: v.view!,
      favorites: [...new Set(v.favorites.map((id) => id.toLowerCase()))],
    };
  } catch {
    return defaultHomePreferences();
  }
}

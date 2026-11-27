import 'server-only';
import { initialAppearance, validAppearance, type Appearance } from '@auluniva/appearance';
export async function requestAppearance(): Promise<{ appearance: Appearance; confirmed: boolean }> {
  try {
    const base = process.env.API_INTERNAL_URL;
    if (!base) throw new Error('Missing API URL');
    const response = await fetch(base.replace(/\/$/, '') + '/api/v1/appearance', {
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) throw new Error('Unavailable appearance');
    const data: unknown = await response.json();
    if (
      !data ||
      typeof data !== 'object' ||
      !('appearance' in data) ||
      !validAppearance(data.appearance)
    )
      throw new Error('Invalid appearance');
    return { appearance: data.appearance, confirmed: true };
  } catch {
    return { appearance: { ...initialAppearance }, confirmed: false };
  }
}

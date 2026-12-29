import type { Pharmacy, Medicine } from './types';

const DEFAULT_API_BASE_URL = 'http://127.0.0.1:4000';

const trimTrailingSlash = (url: string) => url.replace(/\/+$/, '');

const demoOrigin = 'https://curelink-data-pratyushraj03.vercel.app';
export const API_BASE_URL = import.meta.env.PROD ? demoOrigin : trimTrailingSlash(
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
);

export const buildApiUrl = (path: string) => {
  if (!path.startsWith('/')) {
    return `${API_BASE_URL}/${path}`;
  }
  return `${API_BASE_URL}${path}`;
};

interface Catalogue {
  demo: boolean;
  version: number;
  medicines: Medicine[];
  pharmacies: Pharmacy[];
  offers: { medicine_id: number; pharmacy_id: number; price: number; in_stock: number }[];
}

function distanceKm(lat: number, lng: number, store: Pharmacy) {
  const rad = Math.PI / 180;
  const a = Math.sin((lat - store.lat) * rad / 2) ** 2
    + Math.cos(lat * rad) * Math.cos(store.lat * rad) * Math.sin((lng - store.lng) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
}

// Only fetch the fixed public fixture. Keep the search string and coordinates in this tab.
export async function readApi(url: string, options: { signal: AbortSignal }) {
  if (!import.meta.env.PROD) return fetch(url, options);
  const { pathname, searchParams } = new URL(url);
  const response = await fetch(demoOrigin + '/catalogue.json', {
    ...options, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
  });
  if (!response.ok) throw new Error('Demo catalogue unavailable');
  const data: Catalogue = await response.json();
  if (!data.demo || data.version !== 1) throw new Error('Unsupported demo catalogue');

  if (pathname === '/api/medicines/search') {
    const query = (searchParams.get('q') || '').trim().toLowerCase();
    const results = data.medicines.filter(m => m.name.toLowerCase().includes(query)).map(m => {
      const prices = data.offers.filter(o => o.medicine_id === m.id).map(o => o.price);
      return { ...m, lowest_price: prices.length ? Math.min(...prices) : null,
        highest_price: prices.length ? Math.max(...prices) : null, available_pharmacies: prices.length };
    });
    return Response.json({ results, pagination: { total: results.length } });
  }

  const comparison = pathname.match(/^\/api\/medicines\/(\d+)\/price-comparison$/);
  if (!comparison && pathname !== '/api/pharmacies/nearby') throw new Error('Unsupported demo route');
  const id = Number(comparison?.[1] ?? searchParams.get('medicine_id'));
  const stores = data.pharmacies.flatMap(store => {
    const offer = data.offers.find(o => o.medicine_id === id && o.pharmacy_id === store.id);
    if (id && !offer) return [];
    return [{ ...store, ...offer, distance: distanceKm(Number(searchParams.get('lat')),
      Number(searchParams.get('lng')), store) }];
  }).sort((a, b) => a.distance - b.distance);
  return Response.json(comparison ? { localPrices: stores, onlinePlatforms: [] } : { results: stores });
}

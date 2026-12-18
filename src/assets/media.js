// Central media manifest for Rentel Rexx.
// Photos (Unsplash License) are stored locally in /public/media,
// so the demo works offline. Photo IDs below record each image's Unsplash source for attribution/replacement.
// Replace with Rentel Rexx's own approved photography when supplied: overwrite /public/media/photos/<key>.jpg.

const u = (id, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

/** Remote Unsplash URL for a photo id (only used for images not stored locally). */
export const img = (id, w) => u(id, w);
const local = (key) => `/media/photos/${key}.jpg`;

/** Homepage hero background: matte black Mercedes-Benz sedan at dusk (Unsplash fzfwcn5rrtU, Unsplash License). */
export const HERO_IMAGE = {
  src: '/media/photos/hero.jpg', // 2560×1707
  credit: 'Unsplash — “Matte black Mercedes-Benz sedan” by @ceorana (Unsplash License)',
};

export const PHOTOS = {
  sedanNight: { id: '1613033686399-aa7c18d6d760', alt: 'Black executive sedan on a city road at night' },
  sedanMercedes: { id: '1629005559534-e71542e2a24a', alt: 'Black Mercedes-Benz sedan on the road' },
  suvRangeRover: { id: '1555404610-4f6162df064d', alt: 'Black Range Rover luxury SUV' },
  suvNight: { id: '1683778547049-8d969766b441', alt: 'Large black SUV parked at night' },
  van: { id: '1578557904035-f68542b3770e', alt: 'Black Mercedes-Benz people mover van on the road' },
  electric: { id: '1536883442700-ffaa4d76e372', alt: 'Black Tesla Model S electric car at night' },
  sedanAudi: { id: '1541800658-6599fffd81c1', alt: 'Black Audi sedan on a scenic road' },
  interior: { id: '1758174816029-173752a0d11b', alt: 'Car interior with leather seats and dashboard' },
  chauffeur: { id: '1632656269435-77b10f3fcbc6', alt: 'Man in a suit standing beside a car' },
  doorOpen: { id: '1656345261557-b2334c51654c', alt: 'Person opening a car door' },
  airport: { id: '1642035148715-7cc0c7538904', alt: 'Airport terminal with a departures board' },
  melbourneTram: { id: '1721716772804-ef3081da5686', alt: 'Melbourne tram passing Flinders Street Station' },
  skyline: { id: '1757657395048-bf8b4765efd6', alt: 'City skyline across the water at sunset' },
  nightRoad: { id: '1761897526071-5e29319b4751', alt: 'Light trails on a city highway at night' },
  traveller: { id: '1504150558240-0b4fd8946624', alt: 'Traveller with luggage inside an airport' },
};

/** URL for a named photo. `photoUrl('van', 800)` */
// Local files are 1600px wide; `w` is kept for API compatibility.
// eslint-disable-next-line no-unused-vars
export const photoUrl = (key, w = 1600) => (PHOTOS[key] ? local(key) : FALLBACK_VEHICLE_IMAGE);

/** Neutral fallback for any vehicle without an approved photo (inline SVG, no network). */
export const FALLBACK_VEHICLE_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2e48"/><stop offset="1" stop-color="#0e1726"/></linearGradient></defs><rect width="800" height="500" fill="url(#g)"/><path d="M190 320c10-40 40-70 80-80l60-40c20-12 40-18 70-18h70c30 0 55 10 75 28l45 40c40 6 70 30 80 70v20H190z" fill="none" stroke="#b8975a" stroke-width="4" opacity=".7"/><circle cx="290" cy="340" r="30" fill="none" stroke="#b8975a" stroke-width="4" opacity=".7"/><circle cx="520" cy="340" r="30" fill="none" stroke="#b8975a" stroke-width="4" opacity=".7"/><text x="400" y="430" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#c9ad78" opacity=".8">Vehicle photo pending</text></svg>`
  );


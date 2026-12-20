export type WasteCategory = 'recycle' | 'organic' | 'hazardous' | 'residue';

export interface WasteClass {
  key: string;
  label: string;
  category: WasteCategory;
  bin: string;
  binColor: string;
  examples: string;
  guidance: string;
}

export interface SampleItem {
  id: string;
  label: string;
  classKey: string;
  image: string;
}

export const CATEGORY_STYLES: Record<WasteCategory, { label: string; badgeBg: string; badgeText: string; badgeBorder: string; softBg: string; solid: string }> = {
  recycle: { label: 'Daur Ulang (Wadah Biru)', badgeBg: '#EFF6FF', badgeText: '#1D4ED8', badgeBorder: '#BFDBFE', softBg: '#EFF6FF', solid: '#1D4ED8' },
  organic: { label: 'Organik / Kompos (Wadah Hijau)', badgeBg: '#F0FDF4', badgeText: '#15803D', badgeBorder: '#BBF7D0', softBg: '#F0FDF4', solid: '#15803D' },
  hazardous: { label: 'Limbah B3 (Wadah Kuning/Oranye)', badgeBg: '#FFFBEB', badgeText: '#B45309', badgeBorder: '#FDE68A', softBg: '#FFFBEB', solid: '#B45309' },
  residue: { label: 'Residu / TPA (Wadah Abu-abu)', badgeBg: '#F8FAFC', badgeText: '#334155', badgeBorder: '#CBD5E1', softBg: '#F8FAFC', solid: '#334155' },
};

export const WASTE_CLASSES: WasteClass[] = [
  { key: 'battery', label: 'Baterai', category: 'hazardous', bin: 'Wadah B3 (Kuning/Oranye)', binColor: '#B45309', examples: 'Baterai AA/AAA, baterai kancing, power bank rusak.', guidance: 'Pisahkan, simpan kering, lalu serahkan ke titik limbah B3.' },
  { key: 'cardboard', label: 'Kardus', category: 'recycle', bin: 'Wadah Daur Ulang (Biru)', binColor: '#1D4ED8', examples: 'Kardus paket, karton makanan kering, box kemasan.', guidance: 'Lipat, pastikan kering dan bersih dari minyak/noda makanan.' },
  { key: 'glass', label: 'Kaca', category: 'recycle', bin: 'Wadah Daur Ulang (Biru)', binColor: '#1D4ED8', examples: 'Botol kaca, toples kaca, pecahan kaca bersih.', guidance: 'Kosongkan, bilas, tangani pecahan kaca dengan hati-hati.' },
  { key: 'metal', label: 'Logam', category: 'recycle', bin: 'Wadah Daur Ulang (Biru)', binColor: '#1D4ED8', examples: 'Kaleng minuman, kaleng makanan, tutup botol logam.', guidance: 'Kosongkan sisa isi, bilas, lalu masukkan ke wadah daur ulang.' },
  { key: 'organic', label: 'Organik', category: 'organic', bin: 'Wadah Organik/Kompos (Hijau)', binColor: '#15803D', examples: 'Sisa makanan, kulit buah, ampas sayur.', guidance: 'Pisahkan dari anorganik, tiriskan cairan sebelum dikompos.' },
  { key: 'paper', label: 'Kertas', category: 'recycle', bin: 'Wadah Daur Ulang (Biru)', binColor: '#1D4ED8', examples: 'Kertas HVS, koran, majalah, kertas kemasan bersih.', guidance: 'Pastikan kering, tidak berminyak, lalu lipat rapi.' },
  { key: 'plastic', label: 'Plastik', category: 'recycle', bin: 'Wadah Daur Ulang (Biru)', binColor: '#1D4ED8', examples: 'Botol plastik, gelas plastik, kemasan plastik bersih.', guidance: 'Kosongkan, bilas, dan remas sebelum masuk wadah daur ulang.' },
  { key: 'textile', label: 'Tekstil', category: 'residue', bin: 'Wadah Residu / Donasi Tekstil', binColor: '#334155', examples: 'Kain bekas, pakaian rusak, handuk/kain lap.', guidance: 'Donasikan jika layak pakai; yang rusak berat masuk residu.' },
  { key: 'trash', label: 'Residu', category: 'residue', bin: 'Wadah Residu / TPA (Abu-abu)', binColor: '#334155', examples: 'Tisu kotor, pembungkus multilayer, sampah campur tidak terpilah.', guidance: 'Masukkan ke residu jika tak bisa didaur ulang/kompos.' },
];

export const WASTE_BY_KEY: Record<string, WasteClass> = Object.fromEntries(WASTE_CLASSES.map((item) => [item.key, item]));

export const SAMPLES: SampleItem[] = [
  { id: 'plastic', label: 'Botol Plastik', classKey: 'plastic', image: '/samples/plastik.png' },
  { id: 'cardboard', label: 'Kardus Bekas', classKey: 'cardboard', image: '/samples/kardus.png' },
  { id: 'organic', label: 'Sisa Makanan', classKey: 'organic', image: '/samples/organik.png' },
  { id: 'metal', label: 'Kaleng Logam', classKey: 'metal', image: '/samples/logam.png' },
  { id: 'battery', label: 'Baterai (B3)', classKey: 'battery', image: '/samples/baterai.png' },
];

export const CLASS_ORDER = WASTE_CLASSES.map((item) => item.key);
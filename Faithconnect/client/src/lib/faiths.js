// One entry per tradition. Image files live in client/public/faiths/<slug>/ (hero.jpg, about.jpg, photo1-4.jpg, arch1-5.png).
// A missing image is simply skipped and the themed colour background shows instead.
// Every tradition uses the same photo-free look (themed gradient hero + illustrated ceremony cards), as Christianity and Jainism.
const imgs = (slug, o) => ({ ...o });

export const FAITHS = [
  { slug: 'hinduism',  motif: 'lotus', greeting: 'Namaste', name: 'Hinduism', officiant: 'priests', heading: 'Seek the right priest for your puja and samskara',
    intro: 'Book verified pandits for Griha Pravesh, Satyanarayan Katha, Vivah and more, in your language and tradition.',
    theme: { p: '#F26A1B', d: '#8A2B0B', s: '#FFF1E6', b1: '#FFD7AE', b2: '#FFEBD6', l: '#FFB36B' },
    images: imgs('hinduism', {}) },
  { slug: 'islam',  motif: 'star8', greeting: 'As-salamu alaykum', name: 'Islam', officiant: 'imams', heading: 'Verified imams for Nikah, Dua and Quran Khwani',
    intro: 'Find trusted imams and maulanas who follow your school of thought and speak your language.',
    theme: { p: '#C28A24', d: '#0E5A45', s: '#EAF6EE', b1: '#CBE8D5', b2: '#E9F6EE', l: '#9EDDB8' },
    images: imgs('islam', {}) },
  { slug: 'buddhism',  motif: 'wheel', greeting: 'May all beings be happy', name: 'Buddhism', officiant: 'monks', heading: 'Monks for house blessings, paritta chanting and peace prayers',
    intro: 'Invite experienced monks and ritual specialists to bless your home, office or family occasion.',
    theme: { p: '#F7931E', d: '#A3200D', s: '#FFF4E2', b1: '#FFE2A8', b2: '#FFF0CF', l: '#FFD27A' },
    images: imgs('buddhism', {}) },
  { slug: 'christianity', motif: 'cross', greeting: 'Peace be with you', name: 'Christianity', officiant: 'pastors', heading: 'Pastors for blessings, baptisms and weddings',
    intro: 'Book a pastor or priest from your denomination for House Blessings, Baptism, weddings and memorial services.',
    theme: { p: '#3B74C9', d: '#1F4E9C', s: '#EEF3FA', b1: '#D3E3F8', b2: '#EAF2FD', l: '#9EC5F5' }, images: imgs('christianity', {}) },
  { slug: 'sikhism', motif: 'chakra', greeting: 'Sat Sri Akal', name: 'Sikhism', officiant: 'granthis', heading: 'Granthis for Anand Karaj, Path and Ardas',
    intro: 'Arrange a granthi for Anand Karaj, Sukhmani Sahib Path, Akhand Path, Naam Karan and Ardas for a new home or business.',
    theme: { p: '#E8890C', d: '#1B3F8F', s: '#FFF3D6', b1: '#FFE3A0', b2: '#FFF1C9', l: '#FFD35C' }, images: imgs('sikhism', {}) },
  { slug: 'jainism', motif: 'lotus', greeting: 'Jai Jinendra', name: 'Jainism', officiant: 'ritual specialists', heading: 'Ritual specialists for Jaap, Puja and Vidhi',
    intro: 'Book knowledgeable ritual specialists for Navkar Mantra Jaap, Snatra Puja, Griha Pravesh and Paryushan rituals.',
    theme: { p: '#D8473D', d: '#8C1B14', s: '#FDF0EE', b1: '#FAD3CE', b2: '#FDE8E5', l: '#FFA9A0' }, images: imgs('jainism', {}) },
  { slug: 'zoroastrianism', motif: 'flame', greeting: 'Good thoughts, good words, good deeds', name: 'Zoroastrianism', officiant: 'ritual specialists', heading: 'Parsi ritual specialists for Jashan and Navjote',
    intro: 'Find specialists for Jashan ceremonies, Navjote, wedding blessings and memorial prayers.',
    theme: { p: '#14A3A0', d: '#0D5560', s: '#EAF6F5', b1: '#C5ECEA', b2: '#E4F6F5', l: '#8EDCD8' }, images: imgs('zoroastrianism', {}) },
  { slug: 'online', motif: 'orb', greeting: 'Blessings, wherever you are', name: 'Online / Virtual Services', officiant: 'officiants', heading: 'Live video prayers and blessings, wherever you are',
    intro: 'Video-assisted prayers, blessings and spiritual counselling for NRIs and remote families.',
    theme: { p: '#7A55CC', d: '#4B2F94', s: '#F1EDFA', b1: '#DDD2F7', b2: '#EEE8FB', l: '#C3AEF2' }, images: imgs('online', {}) },
];

export const themeVars = (t) => ({ '--p': t.p, '--d': t.d, '--s': t.s, '--l': t.l });

export const faithByName = (n) => FAITHS.find((x) => x.name === n);
export const slugify = (s = '') => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const hashOf = (s = '') => [...s].reduce((a, c) => a + c.charCodeAt(0), 0);

// Real photo for a ceremony card, if this faith has any (otherwise null and an illustration is drawn)
export function photoFor(faith, name = '', index = 0) {
  const c = faith?.cards;
  if (!c) return null;
  const m = c.map?.find(([re]) => new RegExp(re, 'i').test(name));
  if (m) return { src: m[1], arch: !!m[2] };
  const x = c.cycle?.[index % (c.cycle?.length || 1)];
  return x ? { src: x[0], arch: !!x[1] } : null;
}

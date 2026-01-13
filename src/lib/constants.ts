export const PACKAGES = {
  tuneup: {
    id: 'tuneup',
    name: 'EQ Tune-Up',
    price: 29,
    features: [
      '1 custom preset in your app format',
      '1 revision included',
      'Quick setup guide',
    ],
  },
  fullsession: {
    id: 'fullsession',
    name: 'Full Session',
    price: 59,
    features: [
      '2 presets: "Fun" + "Long Listening"',
      '1 revision included',
      'Priority delivery',
    ],
  },
} as const;

export const ADDON_TASTE = {
  name: 'Taste Discovery Pack',
  price: 19,
  features: [
    '3 different signatures to test',
    'You pick your favorite',
    'We refine the final preset',
  ],
};

export const DEVICE_TYPES = [
  'Android',
  'iPhone',
  'Windows PC',
  'Mac',
] as const;

export const EQ_APPS = [
  'Wavelet (Android)',
  'Poweramp EQ (Android)',
  'Equalizer APO + Peace (Windows)',
  'Qudelix 5K',
  'Other',
] as const;

export const DISLIKES = [
  'Too bright/harsh',
  'Sibilant ("S" sounds hurt)',
  'Vocals too forward ("shouty")',
  'Vocals too recessed',
  'Bass too weak',
  'Bass too boomy',
  'Not enough detail/clarity',
  'Fatiguing after 20–30 minutes',
] as const;

export const GOALS = [
  'More bass punch',
  'More sub-bass rumble',
  'Smoother treble',
  'Clearer vocals',
  'More relaxed vocals',
  'Less fatigue',
  'More sparkle (but not harsh)',
] as const;

export const GENRES = [
  'Pop',
  'Hip-Hop/Rap',
  'Rock',
  'Electronic/EDM',
  'Classical',
  'Jazz',
  'R&B/Soul',
  'Metal',
  'Country',
  'Indie',
  'Lo-Fi',
  'Podcast/Speech',
] as const;

export const TIPS_TYPES = [
  'Silicone',
  'Foam',
  'Not sure',
  'Other',
] as const;

export const ADMIN_PASSWORD = 'eqadmin2024';

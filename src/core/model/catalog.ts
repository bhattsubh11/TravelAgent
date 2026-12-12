import type { Country } from './travel';
// Bundled illustrative photographs, not evidence of the named hotel or destination.
export const countries: readonly Country[] = [
  {
    code: 'ID',
    name: 'Indonesia',
    tagline: 'Slow days. Soulful stays.',
    image: '/images/indonesia.jpg',
    imageCredit: 'Unsplash',
    imageCreditUrl: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4',
  },
  {
    code: 'TH',
    name: 'Thailand',
    tagline: 'Find your own kind of paradise.',
    image: '/images/thailand.jpg',
    imageCredit: 'Unsplash',
    imageCreditUrl: 'https://unsplash.com/s/photos/thailand',
  },
  {
    code: 'VN',
    name: 'Vietnam',
    tagline: 'A beautiful road less travelled.',
    image: '/images/vietnam.jpg',
    imageCredit: 'Unsplash',
    imageCreditUrl: 'https://unsplash.com/s/photos/vietnam',
  },
  {
    code: 'JP',
    name: 'Japan',
    tagline: 'Little moments. Lasting memories.',
    image: '/images/japan.jpg',
    imageCredit: 'Unsplash',
    imageCreditUrl: 'https://unsplash.com/s/photos/japan',
  },
  {
    code: 'SG',
    name: 'Singapore',
    tagline: 'City lights, shared nights.',
    image: '/images/singapore.jpg',
    imageCredit: 'Unsplash',
    imageCreditUrl: 'https://unsplash.com/s/photos/singapore',
  },
];

import type { TravelSearchRequest } from '@/core/model/travel';
export { travelSearchSchema as discoverySchema } from '@/core/model/validation';
export const discoveryDefaults: TravelSearchRequest = {
  country: 'ID',
  destination: '',
  budget: 150000,
  currency: 'INR',
  durationDays: 6,
  travellers: 1,
  origin: '',
  departureDate: '',
  preferences: ['Romance', 'Nature'],
};

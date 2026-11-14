import type { TravelSearchRequest } from '@/core/model/travel';
export { travelSearchSchema as discoverySchema } from '@/core/model/validation';
export const discoveryDefaults: TravelSearchRequest = {
  country: 'ID',
  destinationId: 'all',
  budgetInr: 150000,
  durationDays: 6,
  departureDate: '',
  preferences: ['Romance', 'Nature'],
};

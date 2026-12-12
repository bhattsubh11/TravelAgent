import { describe, it, expect } from 'vitest';
import { discoverySchema, discoveryDefaults } from './discovery';
describe('discovery validation', () => {
  it('accepts a complete request and optional departure', () => {
    expect(discoverySchema.safeParse(discoveryDefaults).success).toBe(true);
  });
  it.each([
    { destination: 'Bali', currency: 'USD', budget: 2500 },
    { durationDays: 90 },
    { preferences: ['quiet', 'street food'] },
    { origin: 'Kolkata' },
  ])('accepts values the middle tier allows: %j', (patch) => {
    expect(discoverySchema.safeParse({ ...discoveryDefaults, ...patch }).success).toBe(true);
  });
  it.each([
    { country: 'Indonesia' },
    { budget: 0 },
    { budget: NaN },
    { budget: 100_000_001 },
    { currency: 'rupee' },
    { durationDays: 0 },
    { durationDays: 3.5 },
    { durationDays: 91 },
    { destination: 'B' },
    { origin: 'x'.repeat(121) },
    { preferences: [] },
    { preferences: ['   '] },
    { preferences: Array.from({ length: 21 }, (_, i) => `p${i}`) },
    { departureDate: '2020-01-01' },
    { departureDate: '2099-02-30' },
  ])('rejects invalid fields: %j', (patch) => {
    expect(discoverySchema.safeParse({ ...discoveryDefaults, ...patch }).success).toBe(false);
  });
});

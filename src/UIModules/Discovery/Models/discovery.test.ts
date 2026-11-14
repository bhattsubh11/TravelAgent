import { describe, it, expect } from 'vitest';
import { discoverySchema, discoveryDefaults } from './discovery';
describe('discovery validation', () => {
  it('accepts a complete request and optional departure', () => {
    expect(discoverySchema.safeParse(discoveryDefaults).success).toBe(true);
  });
  it.each([
    { budgetInr: 9999 },
    { budgetInr: NaN },
    { durationDays: 1 },
    { durationDays: 3.5 },
    { durationDays: 31 },
    { preferences: [] },
    { departureDate: '2020-01-01' },
    { departureDate: '2099-02-30' },
    { destinationId: 'th-1' },
  ])('rejects invalid fields: %j', (patch) => {
    expect(discoverySchema.safeParse({ ...discoveryDefaults, ...patch }).success).toBe(false);
  });
});

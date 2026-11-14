import { z } from 'zod';
import { destinations } from './catalog';
import { preferences } from './travel';
export function localDateString(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export const travelSearchSchema = z
  .object({
    country: z.enum(['ID', 'TH', 'VN', 'JP', 'SG'], { error: 'Choose a country.' }),
    destinationId: z.string(),
    budgetInr: z
      .number({ error: 'Enter your budget.' })
      .finite()
      .int('Use a whole rupee amount.')
      .min(10000, 'Enter at least ₹10,000 for two.')
      .max(5000000, 'Enter a budget up to ₹50,00,000.'),
    durationDays: z
      .number({ error: 'Enter the number of days.' })
      .int('Use a whole number of days.')
      .min(2, 'Plan at least 2 days.')
      .max(30, 'Choose up to 30 days.'),
    departureDate: z
      .string()
      .optional()
      .refine(
        (value) => !value || (z.iso.date().safeParse(value).success && value >= localDateString()),
        'Choose today or a future date.',
      ),
    preferences: z
      .array(z.enum(preferences))
      .min(1, 'Choose at least one travel preference.')
      .max(8),
  })
  .refine(
    (value) =>
      value.destinationId === 'all' ||
      destinations.some((d) => d.id === value.destinationId && d.country === value.country),
    { path: ['destinationId'], message: 'Choose a destination in the selected country.' },
  );
// Historical requests remain valid after departure; the original request was validated at creation.
export const persistedRequestSchema = z
  .object({
    country: z.enum(['ID', 'TH', 'VN', 'JP', 'SG']),
    destinationId: z.string(),
    budgetInr: z.number().int().min(10000).max(5000000),
    durationDays: z.number().int().min(2).max(30),
    departureDate: z.string().optional(),
    preferences: z.array(z.enum(preferences)).min(1).max(8),
  })
  .refine(
    (value) =>
      value.destinationId === 'all' ||
      destinations.some((d) => d.id === value.destinationId && d.country === value.country),
  );

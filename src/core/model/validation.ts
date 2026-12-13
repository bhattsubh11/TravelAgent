import { z } from 'zod';
export function localDateString(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
// The limits below are the middle-tier rules (docs/INTEGRATION_SPEC.md, Section 3.1).
const fields = {
  country: z.string().regex(/^[A-Z]{2}$/, 'Choose a country.'),
  destination: z
    .string()
    .optional()
    .refine((value) => {
      const length = value?.trim().length ?? 0;
      return length === 0 || (length >= 2 && length <= 120);
    }, 'Use 2 to 120 characters, or leave it empty.'),
  budget: z
    .number({ error: 'Enter your budget.' })
    .finite()
    .min(1, 'Enter a budget of at least 1.')
    .max(100_000_000, 'Enter a budget up to 100,000,000.'),
  currency: z.string().regex(/^[A-Z]{3}$/, 'Choose a currency.'),
  durationDays: z
    .number({ error: 'Enter the number of days.' })
    .int('Use a whole number of days.')
    .min(1, 'Plan at least 1 day.')
    .max(90, 'Choose up to 90 days.'),
  travellers: z.number().int().min(1).max(20),
  origin: z.string().max(120, 'Use up to 120 characters.').optional(),
  preferences: z
    .array(z.string().trim().min(1).max(100, 'Use up to 100 characters for each preference.'))
    .min(1, 'Choose at least one travel preference.')
    .max(20, 'Choose up to 20 preferences.'),
};
export const travelSearchSchema = z.object({
  ...fields,
  departureDate: z
    .string()
    .optional()
    .refine(
      (value) => !value || (z.iso.date().safeParse(value).success && value >= localDateString()),
      'Choose today or a future date.',
    ),
});

import { z } from 'zod';
import { isRealCalendarDate } from '../utils/date.util.js';

const CalendarDateSchema = z
  .string({ invalid_type_error: 'date must be a string' })
  .refine(isRealCalendarDate, {
    message: 'must be a valid calendar date in YYYY-MM-DD format',
  });

/**
 * GET /api/v1/summary/income-expense?from&to (f-08 §2.1). Both bounds are optional;
 * the service fills an omitted bound from the current Bangkok month (AC-08.8).
 * `from > to` is checked in the service, after the defaults are applied.
 */
export const SummaryQuerySchema = z
  .object({
    from: CalendarDateSchema.optional(),
    to: CalendarDateSchema.optional(),
  })
  .strict();

export type SummaryQueryDto = z.infer<typeof SummaryQuerySchema>;

/**
 * GET /api/v1/summary/categories?from&to (f-16 §2.1): the same range rules as F-08, so the
 * category total can equal the F-08 expense for the same range.
 */
export const CategoriesQuerySchema = SummaryQuerySchema;

export type CategoriesQueryDto = z.infer<typeof CategoriesQuerySchema>;

/**
 * GET /api/v1/summary/monthly?year (f-16 §1): optional integer year 2000 to 2100, given once.
 * The service defaults it to the current Bangkok year. Unknown parameters are 400.
 */
export const MonthlyQuerySchema = z
  .object({
    year: z
      .string({ invalid_type_error: 'year must be given once' })
      .regex(/^\d{4}$/, { message: 'year must be an integer from 2000 to 2100' })
      .transform(Number)
      .refine((year) => year >= 2000 && year <= 2100, { message: 'year must be an integer from 2000 to 2100' })
      .optional(),
  })
  .strict();

export type MonthlyQueryDto = z.infer<typeof MonthlyQuerySchema>;

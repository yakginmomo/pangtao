import { z } from 'zod';
import { IdParamSchema, PaginationQuerySchema, PositiveSatangSchema } from './common.schema.js';
import { isRealCalendarDate } from '../utils/date.util.js';

const AllocationLineSchema = z
  .object({
    targetAccountId: IdParamSchema,
    amount: PositiveSatangSchema,
    note: z.string().optional(),
  })
  .strict();

/**
 * POST /api/v1/transactions (f-05 §2.1, f-06 §2.1): one body for both forms, discriminated
 * by `kind`. Amounts follow BR-04, and there must be at least one line (BR-05). The
 * form-specific source/target matrix and the future-date rule need database or "today"
 * state, so they live in the service.
 */
const TransactionFieldsSchema = z.object({
  accountId: IdParamSchema,
  txnDate: z
    .string({ required_error: 'txnDate is required', invalid_type_error: 'txnDate must be a string' })
    .refine(isRealCalendarDate, { message: 'txnDate must be a valid calendar date in YYYY-MM-DD format' }),
  totalAmount: PositiveSatangSchema,
  memo: z.string().optional(),
  lines: z.array(AllocationLineSchema).min(1, { message: 'at least one allocation line is required' }),
});

const PaymentBodySchema = TransactionFieldsSchema.extend({ kind: z.literal('PAYMENT') }).strict();
const ReceiptBodySchema = TransactionFieldsSchema.extend({ kind: z.literal('RECEIPT') }).strict();

export const CreateTransactionBodySchema = z.discriminatedUnion('kind', [
  PaymentBodySchema,
  ReceiptBodySchema,
]);

export type CreateTransactionBodyDto = z.infer<typeof CreateTransactionBodySchema>;

/**
 * PATCH /api/v1/transactions/:id (f-13 §2.1, S2-D4): the full new version, with the same field
 * rules as POST but without `kind`, which is fixed; a body with `kind` or any other extra
 * field is 400 VALIDATION_ERROR.
 */
export const UpdateTransactionBodySchema = TransactionFieldsSchema.strict();

export type UpdateTransactionBodyDto = z.infer<typeof UpdateTransactionBodySchema>;

/** A query parameter given once; a repeated parameter arrives as an array and is 400 (f-07 1.4). */
const singleQueryString = (field: string) =>
  z.string({ invalid_type_error: `${field} must be given once` });

const FilterDateSchema = (field: string) =>
  singleQueryString(field).refine(isRealCalendarDate, {
    message: `${field} must be a valid calendar date in YYYY-MM-DD format`,
  });

const FilterIdSchema = (field: string) => singleQueryString(field).uuid({ message: `${field} must be a valid UUID` });

/** f-14 §1: integer satang 0–10,000,000,000, parsed to BigInt (never a float; S3-D7). */
const FilterSatangSchema = (field: string) =>
  singleQueryString(field)
    .regex(/^\d+$/, { message: `${field} must be a non-negative integer number of satang` })
    .transform((value) => BigInt(value))
    .refine((value) => value <= 10_000_000_000n, { message: `${field} must be at most 100,000,000.00 THB` });

/**
 * GET /api/v1/transactions (f-07 1.4, f-15 §2.1, f-14 §1): limit 1–100 (default 50), offset ≥ 0,
 * and the optional filters favorite, from, to, accountId, categoryId, q, minAmount and maxAmount.
 * Unknown, repeated or empty params are 400. `from > to` is reported on `from` and
 * `minAmount > maxAmount` on `minAmount`. Ownership and account type are checked in the service.
 */
export const ListTransactionsQuerySchema = PaginationQuerySchema.extend({
  favorite: z
    .enum(['true', 'false'], {
      message: 'favorite must be true or false',
    })
    .transform((value) => value === 'true')
    .optional(),
  from: FilterDateSchema('from').optional(),
  to: FilterDateSchema('to').optional(),
  accountId: FilterIdSchema('accountId').optional(),
  categoryId: FilterIdSchema('categoryId').optional(),
  q: singleQueryString('q')
    .trim()
    .min(1, { message: 'q must not be empty' })
    .max(100, { message: 'q must be at most 100 characters' })
    .optional(),
  minAmount: FilterSatangSchema('minAmount').optional(),
  maxAmount: FilterSatangSchema('maxAmount').optional(),
})
  .strict()
  .superRefine((query, ctx) => {
    if (query.from !== undefined && query.to !== undefined && query.from > query.to) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['from'], message: 'from must not be later than to' });
    }
    if (query.minAmount !== undefined && query.maxAmount !== undefined && query.minAmount > query.maxAmount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minAmount'],
        message: 'minAmount must not be greater than maxAmount',
      });
    }
  });

export type ListTransactionsQueryDto = z.infer<typeof ListTransactionsQuerySchema>;

/** PATCH /api/v1/transactions/:id/favorite (f-15 §2.1): strictly `{ isFavorite: boolean }`. */
export const UpdateFavoriteBodySchema = z
  .object({
    isFavorite: z.boolean({
      required_error: 'isFavorite is required',
      invalid_type_error: 'isFavorite must be a boolean',
    }),
  })
  .strict();

export type UpdateFavoriteBodyDto = z.infer<typeof UpdateFavoriteBodySchema>;

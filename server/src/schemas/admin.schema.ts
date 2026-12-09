import { z } from 'zod';
import { IdParamSchema, PaginationQuerySchema } from './common.schema.js';
import { LoginSchema } from './auth.schema.js';

/** GET /api/v1/admin/users — limit defaults to 50, maximum 100 (contract §2.1). */
export const ListUsersQuerySchema = PaginationQuerySchema;

/** Route parameter for PATCH /api/v1/admin/users/:id. */
export const UserIdSchema = IdParamSchema;

/** PATCH /api/v1/admin/users/:id — strictly { isActive: boolean } (contract §1). */
export const UpdateUserStatusSchema = z
  .object({
    isActive: z.boolean({
      required_error: 'isActive is required',
      invalid_type_error: 'isActive must be a boolean',
    }),
  })
  .strict();

export type ListUsersQueryDto = z.infer<typeof ListUsersQuerySchema>;
export type UpdateUserStatusDto = z.infer<typeof UpdateUserStatusSchema>;

const PASSWORD_LENGTH_MESSAGE = 'Password must be 12 to 128 characters';

/**
 * POST /api/v1/admin/users (f-17 §1, Q-13, Q-14): exactly { email, displayName, password }.
 * The email is normalised as at login; the password is never trimmed, and no message
 * ever contains its value (NFR-01).
 */
export const CreateUserSchema = z
  .object({
    email: LoginSchema.shape.email,
    displayName: z
      .string({ required_error: 'Display name is required' })
      .trim()
      .min(1, { message: 'Display name is required' })
      .max(100, { message: 'Display name must be at most 100 characters' }),
    password: z
      .string({ required_error: 'Password is required' })
      .min(12, { message: PASSWORD_LENGTH_MESSAGE })
      .max(128, { message: PASSWORD_LENGTH_MESSAGE }),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.password.toLowerCase() === value.email) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['password'], message: 'Password must not be the email' });
    }
  });

export type CreateUserDto = z.infer<typeof CreateUserSchema>;

/**
 * F-17 administrator rules (pure): no database, no I/O.
 */
import { Prisma } from '@prisma/client';
import { AppError } from '../middleware/error.middleware.js';

/** f-17 §2.2: the details name the field so the dialog can show the message under Email. */
export function emailExistsError(): AppError {
  return new AppError(409, 'EMAIL_EXISTS', 'A user with this email already exists', [
    { field: 'email', issue: 'a user with this email already exists' },
  ]);
}

/** True when a Prisma unique-violation `meta.target` (column names or the index name) includes `email`. */
function targetsEmail(target: unknown): boolean {
  if (Array.isArray(target)) return target.includes('email');
  if (typeof target === 'string') return target.includes('email');
  return false;
}

/**
 * f-17 §1: the unique index on `users.email` is the race-safe guard behind the existence
 * check, so a concurrent duplicate is a 409, never a 500. Only a violation on that index
 * is mapped; any other error is returned unchanged.
 */
export function mapDuplicateEmail(error: unknown): unknown {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' && targetsEmail(error.meta?.target)) {
    return emailExistsError();
  }
  return error;
}

import { describe, it, expect } from 'vitest';
import { Prisma } from '@prisma/client';
import type { ZodIssue } from 'zod';
import { CreateUserSchema } from '../../server/src/schemas/admin.schema.js';
import { mapDuplicateEmail } from '../../server/src/services/admin.rules.js';
import { AppError } from '../../server/src/middleware/error.middleware.js';

// Test-only values built here (f-17 §4): not real credentials.
const makePassword = (length: number, prefix = 'unit-pw-') => prefix.padEnd(length, 'q');
const VALID_PASSWORD = makePassword(14);

const validBody = () => ({
  email: 'carol@example.test',
  displayName: 'Carol',
  password: VALID_PASSWORD,
});

/** The field the error middleware reports for a Zod issue (unknown keys name the key). */
function issueField(issue: ZodIssue): string {
  if (issue.code === 'unrecognized_keys') return issue.keys[0] ?? '';
  return issue.path.join('.');
}

function firstIssue(body: Record<string, unknown>): { field: string; text: string } | undefined {
  const result = CreateUserSchema.safeParse(body);
  expect(result.success).toBe(false);
  if (result.success) return undefined;
  return { field: issueField(result.error.issues[0]), text: JSON.stringify(result.error.issues) };
}

describe('F-17 Administrator Creates a User (unit)', () => {
  it('TEST-17.3 (AC-17.3) U: the schema trims and lower-cases the email, trims the name and keeps the password as typed', () => {
    const padded = ` ${VALID_PASSWORD} `;
    const result = CreateUserSchema.safeParse({
      email: '  Carol@Example.TEST ',
      displayName: '  Carol ',
      password: padded,
    });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.email).toBe('carol@example.test');
    expect(result.data.displayName).toBe('Carol');
    expect(result.data.password).toBe(padded);
  });

  it('AC-17.3: a unique violation on users.email maps to 409 EMAIL_EXISTS; any other error passes through unchanged', () => {
    const emailViolation = new Prisma.PrismaClientKnownRequestError('Unique constraint failed on the fields: (`email`)', {
      code: 'P2002',
      clientVersion: 'test',
      meta: { target: ['email'] },
    });
    const mapped = mapDuplicateEmail(emailViolation);
    expect(mapped).toBeInstanceOf(AppError);
    expect((mapped as AppError).statusCode).toBe(409);
    expect((mapped as AppError).code).toBe('EMAIL_EXISTS');

    const otherViolation = new Prisma.PrismaClientKnownRequestError('Unique constraint failed on the fields: (`token_hash`)', {
      code: 'P2002',
      clientVersion: 'test',
      meta: { target: ['token_hash'] },
    });
    expect(mapDuplicateEmail(otherViolation)).toBe(otherViolation);

    const unrelated = new Error('connection lost');
    expect(mapDuplicateEmail(unrelated)).toBe(unrelated);
  });

  describe('TEST-17.4 (AC-17.4) U: the schema rejects each invalid body naming the field, never echoing the password', () => {
    const cases: Array<{ name: string; body: Record<string, unknown>; field: string; password: string }> = [
      { name: 'missing email', body: { displayName: 'Carol', password: VALID_PASSWORD }, field: 'email', password: VALID_PASSWORD },
      { name: 'invalid email', body: { ...validBody(), email: 'carol' }, field: 'email', password: VALID_PASSWORD },
      { name: 'blank display name', body: { ...validBody(), displayName: '   ' }, field: 'displayName', password: VALID_PASSWORD },
      { name: '101-character display name', body: { ...validBody(), displayName: 'n'.repeat(101) }, field: 'displayName', password: VALID_PASSWORD },
      { name: '11-character password', body: { ...validBody(), password: makePassword(11) }, field: 'password', password: makePassword(11) },
      { name: '129-character password', body: { ...validBody(), password: makePassword(129) }, field: 'password', password: makePassword(129) },
      {
        name: 'password equal to the email ignoring case',
        body: { ...validBody(), password: 'Carol@example.test' },
        field: 'password',
        password: 'Carol@example.test',
      },
      { name: 'extra role', body: { ...validBody(), role: 'ADMIN' }, field: 'role', password: VALID_PASSWORD },
      { name: 'extra isActive', body: { ...validBody(), isActive: false }, field: 'isActive', password: VALID_PASSWORD },
    ];

    for (const testCase of cases) {
      it(`${testCase.name} → ${testCase.field}`, () => {
        const issue = firstIssue(testCase.body);
        expect(issue?.field).toBe(testCase.field);
        expect(issue?.text).not.toContain(testCase.password);
      });
    }

    it('accepts the boundaries: a 12- and a 128-character password and a 100-character name', () => {
      expect(CreateUserSchema.safeParse({ ...validBody(), password: makePassword(12) }).success).toBe(true);
      expect(CreateUserSchema.safeParse({ ...validBody(), password: makePassword(128) }).success).toBe(true);
      expect(CreateUserSchema.safeParse({ ...validBody(), displayName: 'n'.repeat(100) }).success).toBe(true);
    });
  });
});

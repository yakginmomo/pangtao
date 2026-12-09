import { ApiErrorResponse } from '../types/auth.types';

/** Parses a JSON response; on failure throws the server's error envelope (or a network-shaped one). */
export async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let errorData: ApiErrorResponse;
    try {
      errorData = await res.json();
    } catch {
      errorData = {
        error: {
          code: 'NETWORK_ERROR',
          message: 'An unexpected network error occurred.',
        },
      };
    }
    throw errorData;
  }
  if (res.status === 204) {
    return {} as T;
  }
  return res.json();
}

/** Reads the message from a thrown error envelope, with a fallback for anything else. */
export function errorMessage(error: unknown, fallback: string): string {
  const candidate = error as Partial<ApiErrorResponse> | undefined;
  return candidate?.error?.message ?? fallback;
}

export function errorCode(error: unknown): string | undefined {
  return (error as Partial<ApiErrorResponse> | undefined)?.error?.code;
}

/**
 * The issue of each VALIDATION_ERROR `details[]` entry that names one of `fields` (the first per
 * field), so a form shows a server validation error on the field it names (f-18 AC-18.3).
 * Any other error gives an empty object.
 */
export function validationIssues<F extends string>(error: unknown, fields: readonly F[]): Partial<Record<F, string>> {
  const issues: Partial<Record<F, string>> = {};
  if (errorCode(error) !== 'VALIDATION_ERROR') return issues;
  for (const detail of (error as Partial<ApiErrorResponse> | undefined)?.error?.details ?? []) {
    const field = fields.find((name) => name === detail.field);
    if (field && issues[field] === undefined) issues[field] = detail.issue;
  }
  return issues;
}

import { describe, it, expect } from 'vitest';
import { ListTransactionsQuerySchema } from '../../server/src/schemas/transaction.schema.js';
import { escapeLikePattern } from '../../server/src/utils/like.util.js';

describe('F-14 Search and Filter History (unit)', () => {
  it('TEST-14.4 (AC-14.4) U: the escape function turns %, _ and \\ into literals', () => {
    expect(escapeLikePattern('100%')).toBe('100\\%');
    expect(escapeLikePattern('a_b')).toBe('a\\_b');
    expect(escapeLikePattern('C:\\temp')).toBe('C:\\\\temp');
    // The backslash is escaped first, so an escaped wildcard is not double-processed.
    expect(escapeLikePattern('\\%_')).toBe('\\\\\\%\\_');
    expect(escapeLikePattern('Team lunch')).toBe('Team lunch');
  });

  describe('TEST-14.7 (AC-14.7) U: the query schema rejects invalid filters naming the parameter', () => {
    const uuid = '6f1c3a52-8d2e-4b7a-9c41-2a5e7d9b0c13';
    const firstIssuePath = (query: Record<string, unknown>) => {
      const result = ListTransactionsQuerySchema.safeParse(query);
      expect(result.success).toBe(false);
      if (result.success) return undefined;
      const issue = result.error.issues[0];
      return issue.code === 'unrecognized_keys' ? issue.keys[0] : issue.path.join('.');
    };

    it.each([
      [{ from: '2026-11-20', to: '2026-11-10' }, 'from'],
      [{ minAmount: '200', maxAmount: '100' }, 'minAmount'],
      [{ accountId: 'abc' }, 'accountId'],
      [{ categoryId: 'abc' }, 'categoryId'],
      [{ q: '' }, 'q'],
      [{ q: '   ' }, 'q'],
      [{ q: 'a'.repeat(101) }, 'q'],
      [{ minAmount: '1.5' }, 'minAmount'],
      [{ minAmount: '-1' }, 'minAmount'],
      [{ maxAmount: '10000000001' }, 'maxAmount'],
      [{ from: '2026-02-30' }, 'from'],
      [{ q: ['a', 'b'] }, 'q'],
      [{ page: '2' }, 'page'],
    ])('%j → %s', (query, field) => {
      expect(firstIssuePath(query)).toBe(field);
    });

    it('accepts every filter together and keeps amounts as bigint satang', () => {
      const result = ListTransactionsQuerySchema.safeParse({
        from: '2026-11-01',
        to: '2026-11-01',
        accountId: uuid,
        categoryId: uuid,
        q: '  Team lunch ',
        minAmount: '0',
        maxAmount: '10000000000',
        favorite: 'true',
      });
      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({
        from: '2026-11-01',
        to: '2026-11-01',
        accountId: uuid,
        categoryId: uuid,
        q: 'Team lunch',
        minAmount: 0n,
        maxAmount: 10_000_000_000n,
        favorite: true,
        limit: 50,
        offset: 0,
      });
    });
  });
});

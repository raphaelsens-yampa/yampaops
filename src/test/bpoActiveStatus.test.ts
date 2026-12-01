import { describe, expect, it } from 'vitest';
import { BPO_ACTIVE_STATUSES, isBpoActiveStatus } from '../../supabase/functions/_shared/bpoStatus';

describe('BPO cross-sell counts while not officially canceled', () => {
  it('keeps clients with payment pending in the active base', () => {
    for (const s of ['active', 'past_due', 'unpaid', 'paused']) {
      expect(isBpoActiveStatus(s)).toBe(true);
    }
  });

  it('drops only officially canceled subscriptions', () => {
    expect(isBpoActiveStatus('canceled')).toBe(false);
    expect(isBpoActiveStatus('incomplete_expired')).toBe(false);
    expect(isBpoActiveStatus(null)).toBe(false);
    expect(isBpoActiveStatus(undefined)).toBe(false);
  });

  it('reads exactly the four pending-or-current statuses', () => {
    expect([...BPO_ACTIVE_STATUSES]).toEqual(['active', 'past_due', 'unpaid', 'paused']);
  });
});

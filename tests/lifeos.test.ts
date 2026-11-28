import { describe, expect, it } from 'vitest';
import { linkedRenewal, renewalFile } from '../src/lib/lifeos';

const record = {
  id: 'music-1', name: '  Music  ', status: 'active' as const, nextDate: '2026-11-28',
  paidUntil: '2026-12-28', offerEnd: '2026-12-01', currentPrice: 292,
  paymentId: 'private-card', notes: 'private memo', couponCode: 'private-code'
};
const origin = 'https://subs.example';

describe('one renewal for LifeOS', () => {
  it('exports only decision fields and links back to the same local identity', () => {
    const file = renewalFile(record, origin);
    expect(file).toEqual({
      format: 'subscriptly-renewal-v1', source_origin: origin, subscription_id: 'music-1',
      name: 'Music', decision: 'renewal', check_back_on: '2026-12-28'
    });
    expect(linkedRenewal('#renewal-' + file?.subscription_id)).toBe(record.id);
    for (const hash of ['#privacy', '#renewal-', '#renewal-../elsewhere', '#renewal-id?other=1']) {
      expect(linkedRenewal(hash)).toBeNull();
    }
  });

  it('uses a trial end or falls back to the effective renewal date', () => {
    const trial = { ...record, status: 'trial' as const };
    expect(renewalFile(trial, origin)).toMatchObject({ decision: 'trial', check_back_on: trial.offerEnd });
    expect(renewalFile({ ...trial, offerEnd: '' }, origin)?.check_back_on).toBe(trial.paidUntil);
  });

  it('rejects unusable records and origins', () => {
    for (const patch of [{ id: 'a/b' }, { name: '  ' }, { name: 'a'.repeat(241) },
      { status: 'paused' as const }, { status: 'cancelled' as const }, { paidUntil: '2027-02-30' }]) {
      expect(renewalFile({ ...record, ...patch }, origin)).toBeNull();
    }
    for (const value of ['null', 'http://subs.example', origin + '/app', 'http://127.evil.example']) {
      expect(renewalFile(record, value)).toBeNull();
    }
  });
});

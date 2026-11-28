import { dueDate } from './calculations';
import type { Subscription } from './types';

const subscriptionId = /^[A-Za-z0-9_-]{1,64}$/;

export function linkedRenewal(hash: string): string | null {
  const id = hash.startsWith('#renewal-') ? hash.slice(9) : '';
  return subscriptionId.test(id) ? id : null;
}

type RenewalFields = Pick<Subscription, 'id' | 'name' | 'status' | 'nextDate' | 'paidUntil' | 'offerEnd'>;

export function renewalFile(sub: RenewalFields, origin: string) {
  if (sub.status !== 'active' && sub.status !== 'trial') return null;
  if (typeof sub.id !== 'string' || typeof sub.name !== 'string') return null;
  let source: URL;
  try { source = new URL(origin); } catch { return null; }
  const loopback = ['localhost', '[::1]'].includes(source.hostname) || /^127\.\d+\.\d+\.\d+$/.test(source.hostname);
  if (source.origin !== origin || !(source.protocol === 'https:' || (source.protocol === 'http:' && loopback))) return null;
  const name = sub.name.trim();
  const day = sub.status === 'trial' && sub.offerEnd ? sub.offerEnd : dueDate(sub);
  if (!subscriptionId.test(sub.id) || !name || [...name].length > 240) return null;
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day.startsWith('0000')) return null;
  const date = new Date(day + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) return null;
  return {
    format: 'subscriptly-renewal-v1',
    source_origin: origin,
    subscription_id: sub.id,
    name,
    decision: sub.status === 'trial' ? 'trial' : 'renewal',
    check_back_on: day
  };
}

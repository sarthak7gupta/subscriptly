// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { getInitialDemoData, loadStoredData, saveStoredData } from '../src/lib/storage';

// Node 26's experimental global localStorage shadows jsdom's and is undefined without a file; use an in-memory one.
const memory = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, String(v)),
  removeItem: (k: string) => void memory.delete(k),
  clear: () => memory.clear()
});

describe('browser persistence', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('loads demo records when no workspace has been saved', () => {
    const workspace = loadStoredData();

    expect(workspace.subscriptions.length).toBeGreaterThan(0);
    expect(workspace.paymentMethods.length).toBeGreaterThan(0);
  });

  it('persists immediate changes and keeps a cleared workspace empty', async () => {
    vi.useFakeTimers();
    const [example] = getInitialDemoData().subscriptions;
    saveStoredData([{ ...example, paymentId: '' }], [], 'INR', '', 'system');
    const save = vi.spyOn(Storage.prototype, 'setItem');

    const { deleteSubscription } = await import('../src/lib/store');
    expect(save).not.toHaveBeenCalled();

    deleteSubscription(example.id);

    const { subscriptions, paymentMethods } = loadStoredData();
    expect(subscriptions).toEqual([]);
    expect(paymentMethods).toEqual([]);
  });

  it('clears only demo records and keeps the user\'s own', async () => {
    vi.resetModules(); // fresh store; empty storage seeds the demo workspace
    const { subscriptions, paymentMethods, hasDemoData, clearDemoData, addSubscription } = await import('../src/lib/store');
    const { get } = await import('svelte/store');
    expect(get(hasDemoData)).toBe(true);

    addSubscription({
      name: 'Mine', category: 'Other', currency: 'INR', regularPrice: 10, currentPrice: 10, cadence: 'monthly',
      nextDate: '2030-01-01', status: 'active', paymentId: 'pm_hdfc', offerType: 'none', reminderDays: 3
    });
    clearDemoData();

    expect(get(hasDemoData)).toBe(false);
    expect(get(subscriptions).map(s => s.name)).toEqual(['Mine']);
    expect(get(subscriptions)[0].paymentId).toBe('');
    expect(get(paymentMethods)).toEqual([]);
  });
});

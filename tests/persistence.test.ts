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
});

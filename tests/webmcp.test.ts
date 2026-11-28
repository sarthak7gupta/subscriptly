import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { subscriptions } from '../src/lib/store';
import type { Subscription } from '../src/lib/types';
import { registerSubscriptionTools } from '../src/lib/webmcp';

type Context = Parameters<typeof registerSubscriptionTools>[0];
type Reviews = Parameters<typeof registerSubscriptionTools>[1];

const fields = {
  name: 'Field Notes',
  regularPrice: 12,
  cadence: 'monthly',
  nextDate: '2028-02-29'
} as const;

const savedSubscription: Subscription = {
  ...fields,
  id: 'field-notes',
  category: 'News & reading',
  currency: 'USD',
  currentPrice: 8,
  status: 'active',
  paymentId: 'personal-card',
  offerType: 'coupon',
  couponCode: 'PRIVATE-CODE',
  reminderDays: 3,
  notes: 'Private note'
};

const savedRecords = [
  savedSubscription,
  { ...savedSubscription, id: 'another-plan', name: 'Another Plan' }
];

async function registerTools() {
  const controller = new AbortController();
  const reviews = {
    edit: vi.fn<Reviews['edit']>(() => true),
    remove: vi.fn<Reviews['remove']>(() => true)
  };
  const registerTool = vi.fn<Context['registerTool']>(async () => {});
  await registerSubscriptionTools({ registerTool }, reviews, controller.signal);

  function tool(name: string) {
    const registration = registerTool.mock.calls.find(([definition]) => definition.name === name);
    if (!registration) throw new Error(`Tool ${name} was not registered`);
    return registration[0];
  }

  return { controller, reviews, registerTool, tool };
}

describe('Subscriptly WebMCP tools', () => {
  let originalSubscriptions: Subscription[];

  beforeEach(() => {
    originalSubscriptions = get(subscriptions);
    subscriptions.set(savedRecords);
  });

  afterEach(() => {
    subscriptions.set(originalSubscriptions);
  });

  it('registers the four scoped tools with input schemas and a shared lifecycle signal', async () => {
    const { controller, registerTool, tool } = await registerTools();

    expect(registerTool.mock.calls.map(([definition]) => definition.name).sort()).toEqual([
      'add_subscription', 'edit_subscription', 'list_subscriptions', 'remove_subscription'
    ]);
    for (const [definition, options] of registerTool.mock.calls) {
      expect(options?.signal).toBe(controller.signal);
      expect(definition.inputSchema).toMatchObject({ type: 'object' });
    }
    expect(tool('list_subscriptions').annotations?.readOnlyHint).toBe(true);
    expect(tool('add_subscription').inputSchema).toMatchObject({
      required: expect.arrayContaining(['name', 'regularPrice', 'cadence', 'nextDate'])
    });
    expect(tool('edit_subscription').inputSchema).toMatchObject({
      required: expect.arrayContaining(['id', 'changes'])
    });
  });

  it('searches by name and returns billing records without private details', async () => {
    const { tool } = await registerTools();
    const list = tool('list_subscriptions');

    expect(await list.execute(undefined)).toMatchObject({
      subscriptions: [{ id: savedSubscription.id }, { id: 'another-plan' }]
    });
    const result = await list.execute({ query: 'fIeLd' });
    expect(result).toMatchObject({
      subscriptions: [{ ...fields, id: savedSubscription.id, currency: 'USD' }]
    });
    expect(JSON.stringify(result)).not.toMatch(/"(?:notes|paymentId|couponCode)"|Private note|personal-card|PRIVATE-CODE/);
  });

  it('opens add, edit, and removal requests without writing to the ledger', async () => {
    const { reviews, tool } = await registerTools();
    const draft = { ...fields, name: 'New Plan', currency: 'USD' };
    const changes = { status: 'paused', regularPrice: 13 };

    expect(await tool('add_subscription').execute(draft)).toMatchObject({ status: 'review_required' });
    expect(reviews.edit.mock.calls[0]?.[0]).toEqual(draft);
    expect(reviews.edit.mock.calls[0]?.[1]).toBeUndefined();
    expect(await tool('edit_subscription').execute({ id: savedSubscription.id, changes })).toMatchObject({ status: 'review_required' });
    expect(reviews.edit).toHaveBeenLastCalledWith(changes, savedSubscription);
    expect(await tool('remove_subscription').execute({ id: savedSubscription.id })).toMatchObject({ status: 'review_required' });
    expect(reviews.remove).toHaveBeenCalledWith(savedSubscription);
    expect(get(subscriptions)).toEqual(savedRecords);
  });

  it('rejects incomplete or invalid drafts and unknown record IDs before invoking review', async () => {
    const { reviews, tool } = await registerTools();
    const add = tool('add_subscription');
    const edit = tool('edit_subscription');

    for (const invalid of [
      { name: 'Only a name' },
      { ...fields, regularPrice: -1 },
      { ...fields, regularPrice: '12' },
      { ...fields, nextDate: '2027-02-29' },
      { ...fields, cadence: 'annual' },
      { ...fields, cadence: 'custom' },
      { ...fields, customDays: 45 },
      { ...fields, paymentId: 'unexpected-field' }
    ]) {
      expect(await add.execute(invalid)).toMatchObject({ error: expect.any(String) });
    }
    expect(await edit.execute({ id: savedSubscription.id, changes: {} })).toMatchObject({ error: expect.any(String) });
    expect(await edit.execute({ id: 'unknown', changes: { name: 'Renamed' } })).toMatchObject({ error: expect.any(String) });
    expect(await tool('remove_subscription').execute({ id: 'unknown' })).toMatchObject({ error: expect.any(String) });
    expect(reviews.edit).not.toHaveBeenCalled();
    expect(reviews.remove).not.toHaveBeenCalled();
    expect(get(subscriptions)).toEqual(savedRecords);
  });

  it('reports a busy review and prevents invocations after cancellation or revocation', async () => {
    const { controller, reviews, tool } = await registerTools();
    reviews.edit.mockReturnValueOnce(false);
    expect(await tool('add_subscription').execute(fields)).toMatchObject({ error: expect.any(String) });

    const cancelled = new AbortController();
    cancelled.abort();
    const remove = tool('remove_subscription');
    const input = { id: savedSubscription.id };
    expect(await remove.execute(input, { signal: cancelled.signal })).toMatchObject({ error: expect.any(String) });
    controller.abort();
    expect(await remove.execute(input)).toMatchObject({ error: expect.any(String) });
    expect(reviews.remove).not.toHaveBeenCalled();
    expect(get(subscriptions)).toEqual(savedRecords);
  });
});

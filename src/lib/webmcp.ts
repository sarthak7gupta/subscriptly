import { get } from 'svelte/store';
import { z } from 'zod/v4';
import { CADENCE_LABELS, CURRENCY_SYMBOLS, effectivePrice } from './calculations';
import { subscriptions } from './store';
import { CATEGORIES, type Cadence, type Currency, type Subscription } from './types';

const name = z.string().trim().min(1).max(160).describe('Service or plan name');
const regularPrice = z.number().min(0).describe('Regular cost per billing cycle in the subscription currency');
const cadence = z.enum(Object.keys(CADENCE_LABELS) as Cadence[]);
const nextDate = z.iso.date().refine(value => Number(value.slice(0, 4)) >= 1000, 'Use a four-digit year of 1000 or later')
  .describe('Next renewal date in YYYY-MM-DD format');
const optionalFields = {
  currency: z.enum(Object.keys(CURRENCY_SYMBOLS) as Currency[]).optional(),
  category: z.enum(CATEGORIES).optional(),
  status: z.enum(['active', 'trial', 'paused', 'cancelled']).optional()
    .describe('Status in Subscriptly only'),
  paidUntil: z.iso.date().optional()
    .describe('Date through which the subscription is already paid, in YYYY-MM-DD format; nothing is due before it'),
  autopay: z.boolean().optional()
    .describe('True if the provider charges automatically; false if the user must pay manually when the term ends'),
  customDays: z.number().int().min(1).max(36525).optional()
    .describe('Number of days between renewals for custom cadence')
};
const addInput = z.strictObject({ name, regularPrice, cadence, nextDate, ...optionalFields });
const changes = addInput.partial().refine(value => Object.keys(value).length > 0, 'Provide at least one change');
const id = z.string().min(1).describe('Subscription ID returned by list_subscriptions');
const editInput = z.strictObject({ id, changes });

export type SubscriptionDraft = z.infer<typeof changes>;

type ToolResult = { error: string } | { status: 'review_required'; message: string } | {
  subscriptions: Array<Pick<Subscription, 'id' | 'name' | 'category' | 'currency' | 'status' | 'cadence' | 'customDays' | 'nextDate' | 'regularPrice' | 'autopay' | 'paidUntil'> & { effectivePrice: number }>
};

interface Tool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: {
    readOnlyHint: boolean;
    untrustedContentHint: boolean;
    consequentialHint?: boolean;
  };
  execute(input: unknown, options?: { signal?: AbortSignal }): ToolResult;
}

export interface ModelContext {
  registerTool(tool: Tool, options: { signal: AbortSignal }): Promise<void> | void;
}

interface Reviews {
  edit(draft: SubscriptionDraft, sub?: Subscription): boolean;
  remove(sub: Subscription): boolean;
}

function findSubscription(id: string) {
  return get(subscriptions).find(sub => sub.id === id);
}

function checkCadence(draft: SubscriptionDraft, sub?: Subscription) {
  const effectiveCadence = draft.cadence ?? sub?.cadence;
  const customDays = draft.customDays ?? (sub?.cadence === 'custom' ? sub.customDays : undefined);

  if (effectiveCadence !== 'custom' && draft.customDays !== undefined) {
    return 'customDays can only be supplied with custom cadence.';
  }
  if (draft.cadence === 'custom' && (customDays === undefined || !optionalFields.customDays.safeParse(customDays).success)) {
    return 'Provide customDays when using a custom cadence.';
  }
}

function reviewResult(opened: boolean, message: string): ToolResult {
  return opened
    ? { status: 'review_required', message }
    : { error: 'A dialog is already open. Finish or close it before requesting another change.' };
}

export async function registerSubscriptionTools(context: ModelContext, reviews: Reviews, signal: AbortSignal) {
  function tool<T>(
    name: string,
    description: string,
    schema: z.ZodType<T>,
    execute: (value: T) => ToolResult,
    annotations: Tool['annotations']
  ): Tool {
    const { $schema, ...inputSchema } = z.toJSONSchema(schema, { target: 'draft-7', io: 'input' });
    return {
      name, description, inputSchema, annotations,
      execute(input, options) {
        if (signal.aborted || options?.signal?.aborted) return { error: 'Agent access or tool execution was cancelled.' };
        const parsed = schema.safeParse(input ?? {});
        if (!parsed.success) {
          return { error: parsed.error.issues.map(issue => [issue.path.join('.'), issue.message].filter(Boolean).join(': ')).join('; ') };
        }
        return execute(parsed.data);
      }
    };
  }

  const previewOnly = { readOnlyHint: false, untrustedContentHint: false };
  const tools = [
    tool('list_subscriptions', 'List subscriptions in the current Subscriptly tab. Optionally search by name or category. Use the returned IDs to request changes.',
      z.strictObject({ query: z.string().trim().max(160).optional() }), ({ query }) => {
        const term = query?.toLowerCase();
        return {
          subscriptions: get(subscriptions)
            .filter(sub => !term || `${sub.name} ${sub.category}`.toLowerCase().includes(term))
            .map(sub => {
              const { id, name, category, currency, status, cadence, customDays, nextDate, regularPrice, autopay, paidUntil } = sub;
              return {
                id, name, category, currency, status, cadence, customDays, nextDate, regularPrice, autopay, paidUntil,
                effectivePrice: effectivePrice(sub)
              };
            })
        };
      }, { readOnlyHint: true, untrustedContentHint: true }),

    tool('add_subscription', 'Open a prefilled form for the user to review and save a new subscription in Subscriptly. This does not purchase a subscription.',
      addInput, draft => {
        const error = checkCadence(draft);
        if (error) return { error };
        return reviewResult(reviews.edit(draft), 'Review and save the new subscription in the open Subscriptly form.');
      }, previewOnly),

    tool('edit_subscription', 'Open a form to review and save changes to an existing subscription record. Use status to track a pause, resumption or cancellation in Subscriptly.',
      editInput, ({ id, changes }) => {
        const sub = findSubscription(id);
        if (!sub) return { error: 'Subscription not found. Use list_subscriptions to get its current ID.' };
        const error = checkCadence(changes, sub);
        if (error) return { error };
        return reviewResult(reviews.edit(changes, sub), 'Review and save the changes in the open Subscriptly form.');
      }, previewOnly),

    tool('remove_subscription', 'Ask the user to confirm permanently removing a subscription record from Subscriptly. This does not cancel anything with the provider.',
      z.strictObject({ id }), ({ id }) => {
        const sub = findSubscription(id);
        if (!sub) return { error: 'Subscription not found. Use list_subscriptions to get its current ID.' };
        return reviewResult(reviews.remove(sub), 'Confirm or cancel removal in the open Subscriptly dialog.');
      }, { ...previewOnly, consequentialHint: true })
  ];
  await Promise.all(tools.map(definition => context.registerTool(definition, { signal })));
}

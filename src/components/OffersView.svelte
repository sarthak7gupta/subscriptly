<script lang="ts">
  import {
    subscriptions,
    currency,
    totalSavings,
    showToast
  } from '../lib/store';
  import {
    formatMoney,
    formatDate,
    dueLabel,
    effectivePrice,
    calculateSavings,
    CADENCE_LABELS,
    daysUntil
  } from '../lib/calculations';
  import type { Subscription } from '../lib/types';
  import { Tag, Copy, Check, Plus } from 'lucide-svelte';

  export let onOpenAdd: () => void;
  export let onEditSub: (sub: Subscription) => void;

  const filters = [
    { id: 'all', label: 'All offers' },
    { id: 'active', label: 'Active' },
    { id: 'expiring', label: 'Expiring soon' }
  ] as const;

  const offerLabels = {
    none: 'None',
    free: 'Free trial',
    intro: 'Intro rate',
    coupon: 'Coupon',
    student: 'Student',
    lifetime: 'Lifetime'
  };

  let filter: typeof filters[number]['id'] = 'all';
  let copiedCodeId: string | null = null;

  $: offerSubs = $subscriptions
    .filter(s => s.offerType !== 'none')
    .filter(s => {
      if (filter === 'active') {
        return s.status !== 'cancelled' && (!s.offerEnd || daysUntil(s.offerEnd) >= 0);
      }
      if (filter === 'expiring') {
        return s.offerEnd && daysUntil(s.offerEnd) >= 0 && daysUntil(s.offerEnd) <= 30;
      }
      return true;
    });

  $: expiringSoonCount = $subscriptions.filter(
    s => s.offerEnd && daysUntil(s.offerEnd) >= 0 && daysUntil(s.offerEnd) <= 30
  ).length;

  async function copyCoupon(code: string, id: string) {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      copiedCodeId = id;
      showToast(`Copied coupon code: ${code}`, 'success');
      setTimeout(() => {
        if (copiedCodeId === id) copiedCodeId = null;
      }, 2000);
    } catch {
      showToast(`Coupon: ${code}`, 'info');
    }
  }
</script>

<div class="space-y-8">
  <header class="page-heading flex flex-wrap items-end justify-between gap-5">
    <div>
      <h1 class="page-title">Offers & trials</h1>
      <p class="muted mt-3 max-w-prose">Track discounts, coupon codes, and when your subscriptions return to regular pricing.</p>
    </div>
    <button type="button" onclick={onOpenAdd} class="btn btn-primary">
      <Plus class="w-4 h-4" aria-hidden="true" />
      Track an offer
    </button>
  </header>

  <dl class="grid grid-cols-2 lg:grid-cols-4 border-y border-[var(--line)]">
    <div class="py-4 pr-4">
      <dt class="eyebrow">Estimated savings</dt>
      <dd class="mt-2 text-2xl sm:text-3xl [font-family:var(--font-display)] accent [overflow-wrap:anywhere]">
        {formatMoney($totalSavings, $currency)}
      </dd>
    </div>
    <div class="py-4 px-4 border-l border-[var(--line)]">
      <dt class="eyebrow">Active offers</dt>
      <dd class="mt-2 text-2xl sm:text-3xl [font-family:var(--font-display)]">
        {$subscriptions.filter(s => s.offerType !== 'none' && s.status !== 'cancelled').length}
      </dd>
    </div>
    <div class="py-4 pr-4 lg:pl-4 border-t lg:border-t-0 lg:border-l border-[var(--line)]">
      <dt class="eyebrow">Expiring in 30 days</dt>
      <dd class="mt-2 text-2xl sm:text-3xl [font-family:var(--font-display)]">
        {expiringSoonCount}
      </dd>
    </div>
    <div class="py-4 pl-4 border-l border-t lg:border-t-0 border-[var(--line)]">
      <dt class="eyebrow">Regular prices tracked</dt>
      <dd class="mt-2 text-2xl sm:text-3xl [font-family:var(--font-display)]">
        {$subscriptions.filter(s => s.offerType !== 'none' && s.regularPrice > 0).length}
      </dd>
    </div>
  </dl>

  <section aria-labelledby="offer-register">
    <header class="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-[var(--rule)]">
      <h2 class="section-heading" id="offer-register">Offer register</h2>
      <div class="flex flex-wrap gap-1.5" role="group" aria-label="Filter offers">
        {#each filters as option (option.id)}
          <button
            type="button"
            onclick={() => filter = option.id}
            aria-pressed={filter === option.id}
            class="btn {filter === option.id ? 'btn-primary' : 'btn-secondary'}"
          >
            {option.label}
          </button>
        {/each}
      </div>
    </header>

    {#if offerSubs.length === 0}
      <div class="py-14 text-center border-b border-[var(--line)]">
        <Tag class="w-7 h-7 accent mx-auto mb-3" aria-hidden="true" />
        <h3 class="section-heading">No matching offers</h3>
        <p class="muted mt-2 text-sm">
          {filter === 'all' ? 'Add the terms of a trial or promotion to a subscription to see it here.' : 'Try another filter to see more offers.'}
        </p>
      </div>
    {:else}
      <p class="muted py-2 text-xs min-[850px]:hidden">Scroll to see all columns.</p>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users need to scroll the offer table.) -->
      <div class="overflow-x-auto" role="region" aria-labelledby="offer-register" tabindex="0">
        <table class="w-full min-w-[48rem] text-left">
          <thead class="bg-[var(--wash)]">
            <tr class="eyebrow border-b border-[var(--line)]">
              <th scope="col" class="sticky left-0 z-[1] bg-[var(--wash)] px-3 py-3 font-medium">Subscription</th>
              <th scope="col" class="px-3 py-3 font-medium">Offer</th>
              <th scope="col" class="px-3 py-3 font-medium">Current</th>
              <th scope="col" class="px-3 py-3 font-medium">Regular</th>
              <th scope="col" class="px-3 py-3 font-medium">Ends</th>
              <th scope="col" class="px-3 py-3 font-medium">Est. savings</th>
              <th scope="col" class="px-3 py-3 font-medium">Coupon</th>
              <th scope="col" class="px-3 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {#each offerSubs as sub (sub.id)}
              {@const savings = calculateSavings(sub)}
              {@const remaining = sub.offerEnd ? daysUntil(sub.offerEnd) : 9999}

              <tr class="border-b border-[var(--line)] hover:bg-[var(--wash)] text-sm">
                <th scope="row" class="sticky left-0 z-[1] max-w-44 bg-[var(--sheet)] px-3 py-4 font-normal text-left">
                  <span class="block leading-tight text-lg [font-family:var(--font-display)] [overflow-wrap:anywhere]">{sub.name}</span>
                  <span class="muted text-xs">{sub.category}</span>
                </th>
                <td class="px-3 py-4">{offerLabels[sub.offerType]}</td>
                <td class="px-3 py-4">
                  <span class="block font-mono text-xs">{formatMoney(effectivePrice(sub), sub.currency)}</span>
                  <span class="muted text-xs">{CADENCE_LABELS[sub.cadence]}</span>
                </td>
                <td class="px-3 py-4 font-mono text-xs">{formatMoney(sub.regularPrice, sub.currency)}</td>
                <td class="px-3 py-4">
                  {#if sub.offerEnd}
                    <time datetime={sub.offerEnd} class="block whitespace-nowrap">{formatDate(sub.offerEnd)}</time>
                    <span class="text-xs {remaining <= 7 ? 'accent font-semibold' : 'muted'}">{dueLabel(sub.offerEnd)}</span>
                  {:else}
                    <span class="muted text-xs">No end date</span>
                  {/if}
                </td>
                <td class="px-3 py-4 font-mono text-xs">{formatMoney(savings, sub.currency)}</td>
                <td class="px-3 py-4">
                  {#if sub.couponCode}
                    <button
                      type="button"
                      onclick={() => copyCoupon(sub.couponCode!, sub.id)}
                      class="btn btn-secondary font-mono"
                      aria-label={`Copy ${sub.name} coupon ${sub.couponCode}`}
                      title="Copy coupon code"
                    >
                      <span class="max-w-28 [overflow-wrap:anywhere]">{sub.couponCode}</span>
                      {#if copiedCodeId === sub.id}
                        <Check class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {:else}
                        <Copy class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {/if}
                    </button>
                  {:else}
                    <span class="muted text-xs">None</span>
                  {/if}
                </td>
                <td class="px-3 py-4 text-right">
                  <button type="button" onclick={() => onEditSub(sub)} class="btn btn-secondary" aria-label={`Edit ${sub.name}`}>Edit</button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </section>
</div>

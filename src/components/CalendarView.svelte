<script lang="ts">
  import {
    subscriptions,
    paymentMethods,
    currency,
    advanceSubscriptionDate
  } from '../lib/store';
  import {
    formatMoney,
    formatDate,
    dueLabel,
    effectivePrice,
    CADENCE_LABELS,
    daysUntil,
    parseISODate,
    dueDate
  } from '../lib/calculations';
  import type { Subscription } from '../lib/types';
  import {
    Calendar as CalendarIcon,
    Clock,
    Check,
    CreditCard
  } from 'lucide-svelte';

  export let onEditSub: (sub: Subscription) => void;

  let windowDays = 30;

  $: pmMap = new Map($paymentMethods.map(p => [p.id, p.nickname]));

  $: windowSubs = $subscriptions
    .filter(s => s.status !== 'cancelled' && s.status !== 'paused' && dueDate(s))
    .filter(s => {
      const d = daysUntil(dueDate(s));
      return d >= 0 && d <= windowDays;
    })
    .sort((a, b) => (dueDate(a) || '9999').localeCompare(dueDate(b) || '9999'));

  $: totalDueInWindow = windowSubs.reduce((sum, s) => sum + effectivePrice(s), 0);

  $: expiringOffersInWindow = $subscriptions.filter(s => {
    if (s.offerType === 'none' || !s.offerEnd || s.status === 'cancelled') return false;
    const d = daysUntil(s.offerEnd);
    return d >= 0 && d <= windowDays;
  });
</script>

<div class="space-y-8">
  <header class="page-heading flex flex-wrap items-end justify-between gap-5">
    <div>
      <h1 class="page-title">Renewal calendar</h1>
      <p class="muted mt-3 max-w-prose">See what’s due and which trials or offers are about to end.</p>
    </div>

    <div class="flex flex-wrap gap-1.5" role="group" aria-label="Days ahead">
      {#each [7, 30, 60, 90] as days}
        <button
          type="button"
          onclick={() => windowDays = days}
          aria-pressed={windowDays === days}
          class="btn font-mono {windowDays === days ? 'btn-primary' : 'btn-secondary'}"
        >
          {days} days
        </button>
      {/each}
    </div>
  </header>

  <dl class="grid grid-cols-1 sm:grid-cols-3 border-y border-[var(--line)]">
    <div class="py-4 sm:pr-5">
      <dt class="eyebrow">Due in next {windowDays} days</dt>
      <dd class="mt-2 text-2xl sm:text-3xl [font-family:var(--font-display)]">
        {formatMoney(totalDueInWindow, $currency)}
      </dd>
    </div>
    <div class="py-4 sm:px-5 border-t sm:border-t-0 sm:border-l border-[var(--line)]">
      <dt class="eyebrow">Scheduled renewals</dt>
      <dd class="mt-2 text-2xl sm:text-3xl [font-family:var(--font-display)]">
        {windowSubs.length}
      </dd>
    </div>
    <div class="py-4 sm:pl-5 border-t sm:border-t-0 sm:border-l border-[var(--line)]">
      <dt class="eyebrow flex items-center gap-2">
        <Clock class="w-4 h-4 accent" aria-hidden="true" />
        Trial and offer expiries
      </dt>
      <dd class="mt-2 text-2xl sm:text-3xl [font-family:var(--font-display)] accent">
        {expiringOffersInWindow.length}
      </dd>
    </div>
  </dl>

  <section aria-labelledby="renewal-schedule">
    <div class="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--rule)]">
      <h2 class="section-heading" id="renewal-schedule">Scheduled renewals</h2>
      <span class="eyebrow muted">Earliest first</span>
    </div>

    {#if windowSubs.length === 0}
      <div class="py-14 text-center border-b border-[var(--line)]">
        <CalendarIcon class="w-7 h-7 accent mx-auto mb-3" aria-hidden="true" />
        <h3 class="section-heading">No renewals in this time window</h3>
        <p class="muted mt-2 text-sm">Try a longer date range.</p>
      </div>
    {:else}
      <ol>
        {#each windowSubs as sub (sub.id)}
          {@const dateObj = parseISODate(dueDate(sub))}
          {@const dayNum = dateObj.getDate()}
          {@const monthStr = dateObj.toLocaleDateString('en-US', { month: 'short' })}
          {@const remaining = daysUntil(dueDate(sub))}

          <li class="grid grid-cols-[3rem_minmax(0,1fr)_auto] sm:grid-cols-[3.75rem_minmax(0,1fr)_auto_auto] gap-x-3 sm:gap-x-5 gap-y-2 items-center py-4 border-b border-[var(--line)]">
            <time datetime={dueDate(sub)} aria-label={formatDate(dueDate(sub))} class="self-stretch flex flex-col items-center justify-center border-r border-[var(--line)] pr-3">
              <span class="eyebrow accent">{monthStr}</span>
              <span class="text-2xl leading-none [font-family:var(--font-display)]">{dayNum}</span>
            </time>

            <div class="min-w-0">
              <h3 class="text-lg font-medium leading-tight [font-family:var(--font-display)] [overflow-wrap:anywhere]">{sub.name}</h3>

              <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs muted mt-1">
                <span>{sub.category}</span>
                <span>{CADENCE_LABELS[sub.cadence]}</span>
                {#if sub.paymentId && pmMap.has(sub.paymentId)}
                  <span class="inline-flex items-center gap-1">
                    <CreditCard class="w-3 h-3" aria-hidden="true" />
                    {pmMap.get(sub.paymentId)}
                  </span>
                {/if}
                {#if sub.status === 'trial'}
                  <span class="font-medium accent">Trial</span>
                {/if}
                {#if sub.offerEnd && daysUntil(sub.offerEnd) <= 14}
                  <span class="font-medium accent">Offer ends {formatDate(sub.offerEnd)}</span>
                {/if}
              </div>
            </div>

            <div class="text-right min-w-0">
              <div class="font-mono font-medium text-xs sm:text-sm [overflow-wrap:anywhere]">
                {formatMoney(effectivePrice(sub), sub.currency)}
              </div>
              <div class="text-xs {remaining <= 3 ? 'accent font-semibold' : 'muted'}">
                {dueLabel(dueDate(sub))}
              </div>
            </div>

            <div class="col-start-2 col-end-4 sm:col-auto flex items-center justify-end gap-2">
              <button
                type="button"
                onclick={() => advanceSubscriptionDate(sub.id)}
                class="icon-button"
                aria-label={`Mark ${sub.name} as paid`}
                title="Mark as paid"
              >
                <Check class="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onclick={() => onEditSub(sub)}
                class="btn btn-secondary"
                aria-label={`Edit ${sub.name}`}
              >
                Edit
              </button>
            </div>
          </li>
        {/each}
      </ol>
    {/if}
  </section>
</div>

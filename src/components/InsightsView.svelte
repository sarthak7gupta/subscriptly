<script lang="ts">
  import {
    subscriptions,
    paymentMethods,
    currency,
    totalMonthlySpend,
    totalAnnualSpend,
    categoryBreakdown,
    smartSuggestions
  } from '../lib/store';
  import {
    formatMoney,
    effectiveMonthlyPrice
  } from '../lib/calculations';
  import { AlertCircle, Info } from 'lucide-svelte';

  // Spend by payment method
  $: spendByPayment = $paymentMethods.map(pm => {
    const linked = $subscriptions.filter(s => s.paymentId === pm.id && s.status !== 'cancelled' && s.status !== 'paused');
    const amount = linked.reduce((sum, s) => sum + effectiveMonthlyPrice(s), 0);
    const percent = $totalMonthlySpend > 0 ? Math.round((amount / $totalMonthlySpend) * 100) : 0;
    return {
      pm,
      amount,
      percent,
      count: linked.length
    };
  }).filter(item => item.count > 0).sort((a, b) => b.amount - a.amount);

  // Annual billing potential savings estimation (annual plans usually save ~15%)
  $: monthlyOnlySpend = $subscriptions
    .filter(s => s.cadence === 'monthly' && s.status === 'active')
    .reduce((sum, s) => sum + effectiveMonthlyPrice(s), 0);

  $: potentialAnnualDiscountSavings = Math.round(monthlyOnlySpend * 12 * 0.15);

  // Unused / Trial conversion protection savings
  $: trialFutureCost = $subscriptions
    .filter(s => s.status === 'trial')
    .reduce((sum, s) => sum + (s.regularPrice || 0) * 12, 0);
</script>

<div class="space-y-8">
  <header class="page-heading">
    <h1 class="page-title">Spending insights</h1>
    <p class="muted mt-3 max-w-prose">See where your subscription spending goes and what you could save.</p>
  </header>

  <dl class="grid grid-cols-1 sm:grid-cols-2 border-y border-[var(--rule)]">
    <div class="py-5 sm:pr-6">
      <dt class="eyebrow">Monthly spending</dt>
      <dd class="mt-2 text-3xl sm:text-4xl [font-family:var(--font-display)] [overflow-wrap:anywhere]">
        {formatMoney($totalMonthlySpend, $currency)}
      </dd>
      <dd class="muted mt-2 text-sm">Average monthly cost of active subscriptions</dd>
    </div>
    <div class="py-5 sm:pl-6 border-t sm:border-t-0 sm:border-l border-[var(--line)]">
      <dt class="eyebrow">Annual commitment</dt>
      <dd class="mt-2 text-3xl sm:text-4xl [font-family:var(--font-display)] [overflow-wrap:anywhere]">
        {formatMoney($totalAnnualSpend, $currency)}
      </dd>
      <dd class="muted mt-2 text-sm">Projected cost if all plans renew for 12 months</dd>
    </div>
  </dl>

  <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
    <section class="min-w-0" aria-labelledby="category-spend">
      <h2 class="section-heading pb-3 border-b border-[var(--rule)]" id="category-spend">Spend by category</h2>
      {#if $categoryBreakdown.length === 0}
        <p class="muted text-sm py-4 border-b border-[var(--line)]">Add an active subscription to see the category breakdown.</p>
      {:else}
        <ul>
          {#each $categoryBreakdown as cat (cat.name)}
            <li class="py-3 border-b border-[var(--line)]">
              <div class="flex items-baseline justify-between gap-3 text-sm">
                <span>
                  {cat.name}
                  <small class="muted whitespace-nowrap">({cat.count} {cat.count === 1 ? 'plan' : 'plans'})</small>
                </span>
                <span class="font-mono min-w-0 text-right text-xs [overflow-wrap:anywhere]">
                  {formatMoney(cat.amount, $currency)} <span class="muted whitespace-nowrap">({cat.percent}%)</span>
                </span>
              </div>
              <div class="mt-2 h-1 w-full bg-[var(--wash)]" aria-hidden="true">
                <div class="h-full bg-[var(--accent)]" style:width={`${cat.percent}%`}></div>
              </div>
            </li>
          {/each}
        </ul>
      {/if}
    </section>

    <section class="min-w-0" aria-labelledby="payment-spend">
      <h2 class="section-heading pb-3 border-b border-[var(--rule)]" id="payment-spend">Spend by payment method</h2>
      {#if spendByPayment.length === 0}
        <p class="muted text-sm py-4 border-b border-[var(--line)]">Link an active subscription to a payment method to see its monthly cost.</p>
      {:else}
        <ul>
          {#each spendByPayment as item (item.pm.id)}
            <li class="py-3 border-b border-[var(--line)]">
              <div class="flex items-baseline justify-between gap-3 text-sm">
                <span class="min-w-0 [overflow-wrap:anywhere]">
                  {item.pm.nickname}
                  <small class="muted whitespace-nowrap">({item.count} {item.count === 1 ? 'plan' : 'plans'})</small>
                </span>
                <span class="font-mono min-w-0 text-right text-xs [overflow-wrap:anywhere]">
                  {formatMoney(item.amount, $currency)} <span class="muted whitespace-nowrap">({item.percent}%)</span>
                </span>
              </div>
              <div class="mt-2 h-1 w-full bg-[var(--wash)]" aria-hidden="true">
                <div class="h-full bg-[var(--accent)]" style:width={`${item.percent}%`}></div>
              </div>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  </div>

  <section class="card px-5 py-6 sm:px-6 border-l-2 border-l-[var(--accent)]" aria-labelledby="savings-estimate">
    <h2 class="section-heading" id="savings-estimate">Potential annual savings</h2>
    <p class="mt-2 text-3xl sm:text-4xl [font-family:var(--font-display)] accent [overflow-wrap:anywhere]">
      Up to {formatMoney(potentialAnnualDiscountSavings + trialFutureCost, $currency)}
    </p>
    <dl class="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5 pt-4 border-t border-[var(--line)]">
      <div>
        <dt class="eyebrow">Switch to annual billing</dt>
        <dd class="mt-2 font-mono">~{formatMoney(potentialAnnualDiscountSavings, $currency)}/yr</dd>
        <dd class="muted text-sm mt-1">Assumes a 15% discount on eligible monthly plans.</dd>
      </div>
      <div>
        <dt class="eyebrow">Cancel unused trials</dt>
        <dd class="mt-2 font-mono">{formatMoney(trialFutureCost, $currency)}/yr</dd>
        <dd class="muted text-sm mt-1">Estimated charges if current trials convert to regular pricing.</dd>
      </div>
    </dl>
  </section>

  <section aria-labelledby="spending-review">
    <div class="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--rule)]">
      <h2 class="section-heading" id="spending-review">Items to review</h2>
      <span class="eyebrow muted">{$smartSuggestions.length} found</span>
    </div>

    {#if $smartSuggestions.length > 0}
      <ul>
        {#each $smartSuggestions as item}
          <li class="flex items-start gap-3 py-4 border-b border-[var(--line)]">
            {#if item.severity === 'warning'}
              <AlertCircle class="w-4 h-4 accent mt-0.5 shrink-0" aria-hidden="true" />
            {:else}
              <Info class="w-4 h-4 muted mt-0.5 shrink-0" aria-hidden="true" />
            {/if}
            <div class="min-w-0">
              <h3 class="font-semibold">{item.title}</h3>
              <p class="muted mt-1 text-sm">{item.description}</p>
            </div>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="muted py-4 text-sm border-b border-[var(--line)]">No upcoming trial conversions, duplicates, or unassigned payment methods.</p>
    {/if}
  </section>
</div>

<script lang="ts">
  import {
    activeTab,
    subscriptions,
    paymentMethods,
    currency,
    totalSavings,
    categoryBreakdown,
    advanceSubscriptionDate,
    toggleSubscriptionPause,
    defaultPayment,
    showToast
  } from '../../lib/store';
  import {
    formatMoney,
    formatDate,
    dueLabel,
    effectivePrice,
    effectiveMonthlyPrice,
    CADENCE_LABELS,
    daysUntil,
    dueDate
  } from '../../lib/calculations';
  import { CATEGORIES, type Subscription } from '../../lib/types';
  import { ArrowUpRight, Check, Copy, Edit3, Pause, Play, Plus, Search, Trash2 } from 'lucide-svelte';

  export let onOpenAdd: () => void;
  export let onEditSub: (sub: Subscription) => void;
  export let onRequestDeleteSub: (sub: Subscription) => void;

  let selectedCardId = 'all';
  let searchQuery = '';
  let selectedCategory = '';
  let selectedSubId = '';
  let copiedCodeId: string | null = null;

  $: paymentsById = new Map($paymentMethods.map(payment => [payment.id, payment]));
  $: if (selectedCardId !== 'all' && !paymentsById.has(selectedCardId)) selectedCardId = 'all';

  $: query = searchQuery.trim().toLowerCase();
  $: filteredSubs = $subscriptions.filter(sub => {
    if (selectedCardId !== 'all' && sub.paymentId !== selectedCardId) return false;
    if (selectedCategory && sub.category !== selectedCategory) return false;
    const payment = paymentsById.get(sub.paymentId)?.nickname || '';
    return !query || `${sub.name} ${sub.category} ${sub.notes || ''} ${payment}`.toLowerCase().includes(query);
  });
  $: selectedSub = filteredSubs.find(sub => sub.id === selectedSubId) ?? filteredSubs[0];
  $: activePlans = $subscriptions.filter(sub => sub.status === 'active' || sub.status === 'trial').length;
  $: billableSubs = filteredSubs.filter(sub => sub.status === 'active' || sub.status === 'trial');
  $: visibleMonthlySpend = billableSubs.reduce((sum, sub) => sum + effectiveMonthlyPrice(sub), 0);
  $: expiringOffers = filteredSubs.filter(sub => sub.offerEnd && daysUntil(sub.offerEnd) >= 0 && daysUntil(sub.offerEnd) <= 30);

  $: paymentStats = $paymentMethods.map(payment => {
    const linked = $subscriptions.filter(sub => sub.paymentId === payment.id && sub.status !== 'cancelled');
    const spend = linked.filter(sub => sub.status !== 'paused').reduce((sum, sub) => sum + effectiveMonthlyPrice(sub), 0);
    return { payment, count: linked.length, spend };
  });

  async function copyCoupon(code: string, id: string) {
    try {
      await navigator.clipboard.writeText(code);
      copiedCodeId = id;
      showToast(`Copied coupon: ${code}`, 'success');
      setTimeout(() => {
        if (copiedCodeId === id) copiedCodeId = null;
      }, 2000);
    } catch {
      showToast(`Coupon: ${code}`, 'info');
    }
  }
</script>

<section class="ledger-hero" aria-labelledby="ledger-title">
  <div>
    <h1 id="ledger-title" class="ledger-title"><em>Sub</em>scriptly</h1>
    <p class="ledger-lede">A personal ledger for subscriptions, renewals, and the cards they’re charged to.</p>
    <div class="hero-actions flex flex-wrap gap-2.5">
      <button type="button" class="btn btn-primary" onclick={onOpenAdd}>
        <Plus size={16} aria-hidden="true" /> Add subscription
      </button>
      <button type="button" class="btn btn-secondary" onclick={() => activeTab.set('subscriptions')}>
        View subscriptions <ArrowUpRight size={15} aria-hidden="true" />
      </button>
    </div>
  </div>

  <div class="ledger-seal">
    <span class="eyebrow">In circulation</span>
    <span class="seal-count">{activePlans}</span>
    <span class="eyebrow">{activePlans === 1 ? 'Active plan' : 'Active plans'}</span>
  </div>
</section>

<section class="ledger-summary" aria-label="Spending summary">
  <div class="summary-spend">
    <p class="eyebrow accent">Monthly spend</p>
    <p class="spend-amount">{formatMoney(visibleMonthlySpend, $currency)}</p>
    <p class="muted text-sm">
      <span class="font-mono">{formatMoney(visibleMonthlySpend * 12, $currency)}</span> per year
      {#if selectedCardId !== 'all'}
        <span class="spend-filter">on {paymentsById.get(selectedCardId)?.nickname}</span>
      {/if}
    </p>
  </div>
  <div class="summary-watch">
    <p class="eyebrow accent">Offer watch</p>
    <p class="summary-amount">{expiringOffers.length}</p>
    <p class="muted text-sm">{expiringOffers.length === 1 ? 'Offer ending' : 'Offers ending'} in 30 days</p>
    <p class="savings-line text-sm"><span class="font-mono">{formatMoney($totalSavings, $currency)}</span> in total savings</p>
  </div>
  <div class="summary-categories">
    <p class="eyebrow accent">Top spending categories</p>
    {#if $categoryBreakdown.length}
      <ul class="category-list">
        {#each $categoryBreakdown.slice(0, 3) as category (category.name)}
          <li>
            <div class="flex justify-between gap-2 text-sm">
              <span>{category.name}</span>
              <span class="font-mono text-xs">{category.percent}%</span>
            </div>
            <div class="category-track" aria-hidden="true">
              <div style:width={`${category.percent}%`}></div>
            </div>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="muted mt-2 text-sm">No spending recorded.</p>
    {/if}
  </div>
</section>

<section class="register" aria-labelledby="register-heading">
  <div class="register-heading">
    <h2 id="register-heading" class="section-heading">The subscription register</h2>
    <p class="register-count font-mono muted text-xs">{filteredSubs.length} {filteredSubs.length === 1 ? 'entry' : 'entries'}</p>
  </div>

  <div class="payment-index" aria-label="Filter by payment method" role="group">
    <button type="button" class="payment-slip" onclick={() => selectedCardId = 'all'} aria-pressed={selectedCardId === 'all'}>
      <span>All payment methods</span>
      <span class="slip-detail">{$subscriptions.filter(sub => sub.status !== 'cancelled').length} plans</span>
    </button>
    {#each paymentStats as { payment, count, spend } (payment.id)}
      <button
        type="button"
        class="payment-slip"
        aria-pressed={selectedCardId === payment.id}
        onclick={() => selectedCardId = payment.id}
      >
        <span>{payment.nickname}</span>
        <span class="slip-detail">
          {payment.brand}{payment.last4 ? ` ···· ${payment.last4}` : ''}{payment.id === $defaultPayment ? ' · Default' : ''}
        </span>
        <span class="slip-detail">{count} {count === 1 ? 'plan' : 'plans'} · {formatMoney(spend, $currency)}/mo</span>
      </button>
    {/each}
  </div>

  <div class="register-body">
    <div class="card register-list">
      <div class="register-filters">
        <label class="register-search">
          <Search size={15} aria-hidden="true" />
          <span class="sr-only">Search the register</span>
          <input class="input" type="search" placeholder="Find a plan" bind:value={searchQuery} />
        </label>
        <select class="select" bind:value={selectedCategory} aria-label="Category">
          <option value="">All categories</option>
          {#each CATEGORIES as category (category)}
            <option value={category}>{category}</option>
          {/each}
        </select>
      </div>

      {#if filteredSubs.length === 0}
        <p class="register-empty muted">No subscriptions match these filters.</p>
      {:else}
        <ul aria-label="Matching subscriptions">
          {#each filteredSubs as sub (sub.id)}
            <li class="register-row" class:current={selectedSub?.id === sub.id}>
              <button type="button" class="entry-select" aria-pressed={selectedSub?.id === sub.id} onclick={() => selectedSubId = sub.id}>
                <span class="entry-mark" aria-hidden="true">{sub.initials || sub.name.slice(0, 2).toUpperCase()}</span>
                <span class="entry-identity">
                  <span class="entry-name">{sub.name}</span>
                  <span class="entry-meta">{sub.category} · {paymentsById.get(sub.paymentId)?.nickname || 'Unassigned'}</span>
                </span>
                <span class="entry-amount">
                  <span class="font-mono text-sm">{formatMoney(effectivePrice(sub), sub.currency)}</span>
                  <span class="entry-meta" class:accent={dueDate(sub) && daysUntil(dueDate(sub)) <= 3}>
                    {dueDate(sub) ? dueLabel(dueDate(sub)) : 'No renewal date'}
                  </span>
                </span>
              </button>
              <button
                type="button"
                class="icon-button paid-action"
                onclick={() => advanceSubscriptionDate(sub.id)}
                aria-label={`Mark ${sub.name} as paid`}
                title="Mark as paid"
              >
                <Check size={16} aria-hidden="true" />
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </div>

    <aside class="card entry-details" aria-label="Selected subscription">
      {#if selectedSub}
        {@const sub = selectedSub}
        <div class="details-heading">
          <h3 class="section-heading">{sub.name}</h3>
          <span class="eyebrow entry-status">{sub.status}</span>
        </div>

        <dl class="detail-list">
          <div>
            <dt>Current price</dt>
            <dd><span class="font-mono">{formatMoney(effectivePrice(sub), sub.currency)}</span> <small>{CADENCE_LABELS[sub.cadence]}</small></dd>
          </div>
          <div><dt>Monthly equivalent</dt><dd class="font-mono">{formatMoney(effectiveMonthlyPrice(sub), sub.currency)}</dd></div>
          <div><dt>Next renewal</dt><dd>{formatDate(dueDate(sub))}</dd></div>
          <div><dt>Payment method</dt><dd>{paymentsById.get(sub.paymentId)?.nickname || 'Unassigned'}{#if sub.autopay === false} <small class="accent font-semibold">Pay manually</small>{/if}</dd></div>
        </dl>

        {#if sub.offerType !== 'none'}
          <div class="offer-note">
            <p class="eyebrow accent">{sub.offerType === 'free' ? 'Free trial' : 'Offer'}{#if sub.offerEnd} · {dueLabel(sub.offerEnd)}{/if}</p>
            {#if sub.offerEnd}
              <p class="mt-1 text-sm">Ends {formatDate(sub.offerEnd)}. Regular price <span class="font-mono">{formatMoney(sub.regularPrice, sub.currency)}</span>.</p>
            {/if}
            {#if sub.couponCode}
              {@const code = sub.couponCode}
              <button class="btn btn-secondary mt-2 font-mono" type="button" onclick={() => copyCoupon(code, sub.id)} aria-label={`Copy coupon ${code}`}>
                {code}
                {#if copiedCodeId === sub.id}<Check size={14} />{:else}<Copy size={14} />{/if}
              </button>
            {/if}
          </div>
        {/if}

        {#if sub.notes}<p class="entry-notes text-sm"><strong>Notes</strong> {sub.notes}</p>{/if}

        <div class="detail-actions">
          <button type="button" class="btn btn-secondary" onclick={() => advanceSubscriptionDate(sub.id)}>
            <Check size={15} aria-hidden="true" /> Mark paid
          </button>
          <button
            type="button"
            class="icon-button"
            onclick={() => toggleSubscriptionPause(sub.id)}
            aria-label={sub.status === 'paused' ? 'Resume subscription' : 'Pause subscription'}
            title={sub.status === 'paused' ? 'Resume subscription' : 'Pause subscription'}
          >
            {#if sub.status === 'paused'}<Play size={16} />{:else}<Pause size={16} />{/if}
          </button>
          <button type="button" class="icon-button" onclick={() => onEditSub(sub)} aria-label="Edit selected subscription" title="Edit subscription">
            <Edit3 size={16} />
          </button>
          <button type="button" class="icon-button remove-action" onclick={() => onRequestDeleteSub(sub)} aria-label="Remove selected subscription" title="Remove subscription">
            <Trash2 size={16} />
          </button>
        </div>
      {:else}
        <p class="register-empty muted">Select a subscription to see its billing details.</p>
      {/if}
    </aside>
  </div>
</section>

<style>
  .ledger-hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: clamp(1rem, 4vw, 4rem);
    padding: clamp(0.6rem, 2.2vw, 1.8rem) 0 clamp(1.75rem, 4.5vw, 3.5rem);
  }

  .ledger-title {
    font-family: var(--font-display);
    font-size: clamp(3.9rem, 10.5vw, 9rem);
    font-variation-settings: 'SOFT' 35, 'WONK' 0, 'opsz' 144;
    font-weight: 350;
    letter-spacing: -0.055em;
    line-height: 0.96;
  }

  .ledger-title em {
    padding-inline-end: 0.08em;
    margin-inline-end: -0.025em;
    color: var(--accent);
    font-weight: 480;
    font-variation-settings: 'SOFT' 75, 'WONK' 1, 'opsz' 144;
  }

  @media (forced-colors: none) {
    .ledger-title em {
      background: linear-gradient(115deg, var(--sunset-warm), var(--sunset-rose));
      background-clip: text;
      color: transparent;
    }
  }

  .ledger-lede {
    max-width: 37ch;
    margin: clamp(1rem, 2.2vw, 1.6rem) 0 1.4rem;
    color: var(--muted);
    font-family: var(--font-display);
    font-size: clamp(1.1rem, 2vw, 1.5rem);
    font-weight: 400;
    line-height: 1.43;
  }

  .ledger-seal {
    display: grid;
    place-content: center;
    justify-items: center;
    width: clamp(7.5rem, 15vw, 11.5rem);
    aspect-ratio: 1;
    border: 3px double var(--accent);
    border-radius: 50%;
    color: var(--accent);
    background: repeating-radial-gradient(circle, transparent 0 5px, color-mix(in srgb, var(--accent) 11%, transparent) 5px 6px);
    transform: rotate(-11deg);
    margin-inline-end: clamp(0rem, 3vw, 2.5rem);
  }

  .ledger-seal .eyebrow {
    padding-inline: 0.25rem;
    background: var(--paper);
    text-align: center;
    font-size: 0.625rem;
  }

  .seal-count {
    font: 450 clamp(1.8rem, 5vw, 3.7rem) / 1 var(--font-display);
    padding: 0.17em 0.2em;
    border-radius: 50%;
    background: var(--paper);
  }

  .ledger-summary {
    display: grid;
    grid-template-columns: 1.25fr 0.85fr 1fr;
    border-block: 1px solid var(--line);
    background: color-mix(in srgb, var(--sheet) 62%, transparent);
  }

  .ledger-summary > div {
    min-width: 0;
    padding: clamp(0.9rem, 2.5vw, 1.5rem);
  }

  .ledger-summary > div + div {
    border-inline-start: 1px dashed var(--line);
  }

  .spend-amount {
    font-family: var(--font-display);
    font-size: clamp(2.25rem, 4.9vw, 4.5rem);
    font-weight: 450;
    letter-spacing: -0.045em;
    line-height: 1.1;
    margin-block: 0.2rem 0.25rem;
    overflow-wrap: anywhere;
  }

  .spend-filter { overflow-wrap: anywhere; }

  .summary-amount {
    margin-block: 0.27rem;
    font: 450 2.4rem / 1.1 var(--font-display);
  }

  .savings-line {
    margin-top: 0.25rem;
    color: var(--moss);
  }

  .category-list {
    display: grid;
    gap: 0.6rem;
    margin-top: 0.75rem;
  }

  .category-track {
    height: 3px;
    margin-top: 0.2rem;
    background: var(--wash);
  }

  .category-track > div {
    height: 100%;
    background: var(--accent);
  }

  .register {
    margin-top: clamp(1.9rem, 4vw, 3rem);
  }

  .register-heading {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.25rem 1rem;
    margin-bottom: 1rem;
  }

  .payment-index {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(10rem, 100%), 1fr));
    gap: 0.45rem;
    margin-bottom: 1rem;
  }

  .payment-slip {
    min-width: 0;
    padding: 0.7rem 0.8rem;
    border: 1px solid var(--line);
    border-radius: 3px;
    text-align: start;
    background-color: var(--sheet);
    font-weight: 600;
    font-size: 0.875rem;
    overflow-wrap: anywhere;
  }

  .payment-slip:hover, .payment-slip[aria-pressed='true'] {
    border-color: var(--accent);
    background-color: var(--accent-wash);
  }

  .slip-detail {
    display: block;
    margin-top: 0.15rem;
    color: var(--muted);
    font: 400 0.67rem / 1.45 var(--font-mono);
  }

  .register-body {
    display: grid;
    grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
    align-items: start;
    gap: 1rem;
  }

  .register-filters {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.6rem;
    padding: 0.8rem;
    border-bottom: 1px solid var(--line);
  }

  .register-search {
    position: relative;
    display: block;
    min-width: 0;
    color: var(--muted);
  }

  .register-search :global(svg) {
    position: absolute;
    z-index: 1;
    inset: 50% auto auto 0.65rem;
    pointer-events: none;
    transform: translateY(-50%);
  }

  .register-search input {
    width: 100%;
    padding-inline-start: 1.95rem;
  }

  .register-empty { padding: 1rem; }

  .register-row {
    display: flex;
    gap: 0.125rem;
    align-items: center;
    padding-inline-end: 0.45rem;
  }

  .register-row + .register-row {
    border-top: 1px dashed var(--line);
  }

  .register-row:hover { background: var(--sheet); }
  .register-row.current { background: var(--accent-wash); }

  .entry-select {
    min-width: 0;
    flex: 1;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    text-align: start;
    gap: 0.65rem;
    padding: 0.7rem 0.75rem;
  }

  .entry-select:focus-visible { outline-offset: -2px; }

  .entry-mark {
    display: grid;
    place-items: center;
    width: 2rem;
    aspect-ratio: 1;
    border: 1px solid var(--line);
    border-radius: 3px;
    color: var(--accent);
    font: 500 0.75rem var(--font-mono);
  }

  .entry-identity, .entry-amount {
    display: grid;
    gap: 0.15rem;
    min-width: 0;
  }

  .entry-name { font-weight: 650; }
  .entry-amount { text-align: end; }

  .entry-meta {
    color: var(--muted);
    font-size: 0.72rem;
  }

  .entry-meta.accent { color: var(--accent); }
  .entry-meta, .entry-name, .entry-amount { overflow-wrap: anywhere; }

  .paid-action:hover { color: var(--moss); }

  .entry-details {
    padding: clamp(0.9rem, 2vw, 1.3rem);
  }

  .details-heading {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.4rem;
    padding-bottom: 0.75rem;
    overflow-wrap: anywhere;
  }

  .entry-status { color: var(--accent); }

  .detail-list > div {
    display: grid;
    grid-template-columns: minmax(6rem, 1fr) minmax(0, 1.25fr);
    gap: 0.6rem;
    align-items: baseline;
    border-top: 1px dashed var(--line);
    padding-block: 0.6rem;
    font-size: 0.875rem;
  }

  .detail-list dt, .detail-list small { color: var(--muted); }

  .detail-list dd {
    text-align: end;
    overflow-wrap: anywhere;
  }

  .offer-note {
    border-inline-start: 2px solid var(--accent);
    background: var(--accent-wash);
    padding: 0.65rem 0.75rem;
    margin-top: 0.45rem;
    overflow-wrap: anywhere;
  }

  .offer-note .btn {
    max-width: 100%;
    display: inline-block;
  }

  .offer-note .btn :global(svg) { display: inline; }

  .entry-notes {
    margin-top: 0.65rem;
    color: var(--muted);
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }

  .detail-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    border-top: 1px solid var(--line);
    padding-top: 0.7rem;
    margin-top: 0.7rem;
  }

  .remove-action:hover { color: var(--accent); }

  @media (max-width: 760px) {
    .register-body { grid-template-columns: minmax(0, 1fr); }
    .ledger-summary { grid-template-columns: 1fr 1fr; }
    .ledger-summary > .summary-categories {
      grid-column: 1 / -1;
      border-inline-start: 0;
      border-top: 1px dashed var(--line);
    }
  }

  @media (max-width: 540px) {
    .ledger-hero { grid-template-columns: minmax(0, 1fr); }
    .ledger-title { font-size: clamp(3rem, 17vw, 4rem); }
    .hero-actions .btn { padding-inline: 0.75rem; }
    .ledger-seal {
      width: max-content;
      aspect-ratio: auto;
      display: flex;
      align-items: baseline;
      border: 0;
      border-block-end: 1px dashed var(--rule);
      border-radius: 0;
      background: none;
      transform: none;
      margin: 0;
      padding-block-end: 0.2rem;
    }
    .ledger-seal .eyebrow, .seal-count { background: none; }
    .ledger-seal .eyebrow:first-child { display: none; }
    .seal-count { font-size: 1rem; padding: 0; }
  }

  @media (max-width: 360px) {
    .register-filters { grid-template-columns: minmax(0, 1fr); }
    .entry-select { gap: 0.45rem; padding-inline: 0.5rem; }
    .entry-mark { width: 1.65rem; }
  }
</style>

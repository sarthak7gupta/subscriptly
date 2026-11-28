<script lang="ts">
  import {
    subscriptions,
    paymentMethods,
    currency,
    searchQuery,
    filterCategory,
    filterStatus,
    advanceSubscriptionDate,
    toggleSubscriptionPause,
    showToast,
    triggerCSVExport
  } from '../lib/store';
  import {
    formatMoney,
    formatDate,
    dueLabel,
    effectivePrice,
    effectiveMonthlyPrice,
    CADENCE_LABELS,
    daysUntil,
    dueDate
  } from '../lib/calculations';
  import { downloadBlob } from '../lib/storage';
  import { renewalFile } from '../lib/lifeos';
  import { CATEGORIES, type Subscription, type SubscriptionStatus } from '../lib/types';
  import { Search, Table as TableIcon, LayoutGrid, Check, Pause, Play, Edit3, Trash2, Plus, Download } from 'lucide-svelte';

  export let onOpenAdd: () => void;
  export let onEditSub: (sub: Subscription) => void;
  export let onRequestDeleteSub: (sub: Subscription) => void;

  let viewMode: 'table' | 'cards' = 'table';
  let sortBy: 'date' | 'price' | 'regular' | 'name' = 'date';
  let selectedPaymentId = '';

  let transferHint = '';
  function trackRenewal(sub: Subscription) {
    const renewal = renewalFile(sub, window.location.origin);
    if (!renewal) {
      transferHint = '';
      showToast('This renewal needs a valid ID, name and check-back date.', 'error');
      return;
    }
    downloadBlob(new Blob([JSON.stringify(renewal)], { type: 'application/json' }), 'subscriptly-renewal.json');
    transferHint = 'In LifeOS Settings, choose this file under your Subscriptly connection and confirm the renewal.';
  }

  const statusLabels: Record<SubscriptionStatus, string> = {
    active: 'Active',
    trial: 'Free trial',
    paused: 'Paused',
    cancelled: 'Cancelled'
  };
  const statuses = Object.keys(statusLabels) as SubscriptionStatus[];

  $: pmMap = new Map($paymentMethods.map(payment => [payment.id, payment.nickname]));

  $: filtered = $subscriptions.filter(sub => {
    const query = $searchQuery.toLowerCase().trim();
    if (query) {
      const paymentName = pmMap.get(sub.paymentId) || '';
      const text = `${sub.name} ${sub.category} ${sub.notes || ''} ${paymentName}`.toLowerCase();
      if (!text.includes(query)) return false;
    }
    if ($filterCategory && sub.category !== $filterCategory) return false;
    if ($filterStatus && sub.status !== $filterStatus) return false;
    if (selectedPaymentId && sub.paymentId !== selectedPaymentId) return false;
    return true;
  }).sort((a, b) => {
    if (sortBy === 'date') return (dueDate(a) || '9999').localeCompare(dueDate(b) || '9999');
    if (sortBy === 'price') return effectiveMonthlyPrice(b) - effectiveMonthlyPrice(a);
    if (sortBy === 'regular') return (b.regularPrice || 0) - (a.regularPrice || 0);
    return a.name.localeCompare(b.name);
  });

  $: filteredMonthlyTotal = filtered
    .filter(sub => sub.status !== 'cancelled' && sub.status !== 'paused')
    .reduce((sum, sub) => sum + effectiveMonthlyPrice(sub), 0);
</script>

{#snippet serviceMark(sub: Subscription)}
  <span class="service-mark" style:--service-color={sub.color || 'var(--accent)'} aria-hidden="true">
    {sub.initials || sub.name.slice(0, 2).toUpperCase()}
  </span>
{/snippet}

{#snippet status(sub: Subscription)}
  {@const label = statusLabels[sub.status]}
  <span class="status" data-status={label ? sub.status : 'cancelled'}>{label || statusLabels.cancelled}</span>
{/snippet}

{#snippet autopayTag(sub: Subscription)}
  {#if sub.paidUntil && daysUntil(sub.paidUntil) >= 0 && (sub.status === 'active' || sub.status === 'trial')}
    <span class="detail">Paid until {formatDate(sub.paidUntil)}</span>
  {/if}
  {#if sub.autopay !== undefined && (sub.status === 'active' || sub.status === 'trial')}
    <span class="detail autopay" class:manual={!sub.autopay}>{sub.autopay ? 'Autopay on' : 'Pay manually'}</span>
  {/if}
{/snippet}

{#snippet recordActions(sub: Subscription, card = false)}
  <div class="record-actions" class:card-actions={card}>
    <button
      type="button"
      onclick={() => advanceSubscriptionDate(sub.id)}
      class={card ? 'text-action' : 'icon-button'}
      title="Mark as paid (advance renewal date)"
      aria-label={`Mark paid for ${sub.name}`}
    >
      <Check size={16} />
      {#if card}Mark paid{/if}
    </button>
    {#if sub.status === 'active' || sub.status === 'trial'}
      <button type="button" class="text-action" onclick={() => trackRenewal(sub)}
        aria-label={`Track ${sub.name} in LifeOS`}>Track in LifeOS</button>
    {/if}
    {#if !card}
      {@const pauseLabel = sub.status === 'paused' ? 'Resume' : 'Pause'}
      <button
        type="button"
        onclick={() => toggleSubscriptionPause(sub.id)}
        class="icon-button"
        title={`${pauseLabel} subscription`}
        aria-label={`${pauseLabel} ${sub.name}`}
      >
        {#if sub.status === 'paused'}<Play size={15} />{:else}<Pause size={15} />{/if}
      </button>
    {/if}
    <button
      type="button"
      onclick={() => onEditSub(sub)}
      class={card ? 'text-action' : 'icon-button'}
      title="Edit subscription"
      aria-label={`Edit ${sub.name}`}
    >
      {#if card}Edit{:else}<Edit3 size={15} />{/if}
    </button>
    <button
      type="button"
      onclick={() => onRequestDeleteSub(sub)}
      class="icon-button delete-action"
      title="Delete subscription"
      aria-label={`Delete ${sub.name}`}
    >
      <Trash2 size={15} />
    </button>
  </div>
{/snippet}

<div class="ledger">
  <header class="ledger-heading">
    <h1 class="page-title">Subscriptions</h1>
    <div class="heading-actions">
      <button type="button" class="btn btn-secondary" onclick={triggerCSVExport}>
        <Download size={16} />
        Export CSV
      </button>
      <button type="button" class="btn btn-primary" onclick={onOpenAdd}>
        <Plus size={16} />
        Add subscription
      </button>
    </div>
  </header>

  {#if transferHint}<p role="status" class="muted">{transferHint}</p>{/if}
  <div class="ledger-controls">
    <div class="filter-row">
      <div class="search-field">
        <Search size={16} />
        <input
          type="search"
          placeholder="Search subscriptions"
          aria-label="Search by name, category, notes, or payment method"
          bind:value={$searchQuery}
          class="input"
        />
      </div>

      <select class="select" bind:value={$filterCategory} aria-label="Filter by category">
        <option value="">All categories</option>
        {#each CATEGORIES as category}
          <option value={category}>{category}</option>
        {/each}
      </select>

      <select class="select payment-filter" bind:value={selectedPaymentId} aria-label="Filter by payment method">
        <option value="">All payment methods</option>
        {#each $paymentMethods as payment}
          <option value={payment.id}>{payment.nickname}</option>
        {/each}
      </select>

      <select class="select" bind:value={sortBy} aria-label="Sort subscriptions">
        <option value="date">Due date</option>
        <option value="price">Monthly cost</option>
        <option value="regular">Regular price</option>
        <option value="name">Name (A–Z)</option>
      </select>
    </div>

    <div class="ledger-tools">
      <div class="status-filters" role="group" aria-label="Filter by status">
        <button type="button" aria-pressed={$filterStatus === ''} onclick={() => $filterStatus = ''}>
          All plans <span class="filter-count">{$subscriptions.length}</span>
        </button>
        {#each statuses as key (key)}
          {@const count = $subscriptions.filter(sub => sub.status === key).length}
          <button type="button" aria-pressed={$filterStatus === key} onclick={() => $filterStatus = key}>
            {statusLabels[key]} <span class="filter-count">{count}</span>
          </button>
        {/each}
      </div>

      <div class="view-switch" role="group" aria-label="Subscription layout">
        <button
          type="button"
          class="icon-button"
          onclick={() => viewMode = 'table'}
          aria-pressed={viewMode === 'table'}
          aria-label="Table view"
          title="Table view"
        >
          <TableIcon size={16} />
        </button>
        <button
          type="button"
          class="icon-button"
          onclick={() => viewMode = 'cards'}
          aria-pressed={viewMode === 'cards'}
          aria-label="Grid view"
          title="Grid view"
        >
          <LayoutGrid size={16} />
        </button>
      </div>
    </div>
  </div>

  <div class="ledger-summary">
    <p role="status"><b>{filtered.length}</b> {filtered.length === 1 ? 'subscription' : 'subscriptions'} shown</p>
    <p>Monthly total <b>{formatMoney(filteredMonthlyTotal, $currency)}</b></p>
  </div>

  {#if filtered.length === 0}
    <div class="empty card">
      <h2 class="section-heading">No subscriptions found</h2>
      <p>{$subscriptions.length ? 'Try a different search or change your filters.' : 'Add a subscription to start tracking renewals.'}</p>
    </div>
  {:else if viewMode === 'table'}
    <div class="table-scroll" role="region" aria-label="Subscription ledger" tabindex="0">
      <table>
        <thead>
          <tr>
            <th scope="col">Service</th>
            <th scope="col">Category</th>
            <th scope="col">Cost / cadence</th>
            <th scope="col">Payment method</th>
            <th scope="col">Next renewal</th>
            <th scope="col">Status</th>
            <th scope="col" class="actions-heading">Actions</th>
          </tr>
        </thead>
        <tbody>
          {#each filtered as sub}
            {@const price = effectivePrice(sub)}
            <tr>
              <th scope="row">
                <div class="service">
                  {@render serviceMark(sub)}
                  <div class="service-details">
                    <div class="service-name">
                      {sub.name}
                      {#if sub.offerType !== 'none'}
                        <span class="deal">Deal</span>
                      {/if}
                    </div>
                    {#if sub.notes}<div class="note" title={sub.notes}>{sub.notes}</div>{/if}
                  </div>
                </div>
              </th>
              <td>{sub.category}</td>
              <td>
                <span class="ledger-number">{formatMoney(price, sub.currency)}</span>
                <span class="detail">{CADENCE_LABELS[sub.cadence]}</span>
                {#if sub.regularPrice > price}
                  <span class="detail">Regular {formatMoney(sub.regularPrice, sub.currency)}</span>
                {/if}
              </td>
              <td>{pmMap.get(sub.paymentId) || 'Unassigned'}</td>
              <td>
                <span class="renewal-date">{formatDate(dueDate(sub))}</span>
                {#if dueDate(sub)}
                  <span class="detail" class:urgent={daysUntil(dueDate(sub)) <= 3}>{dueLabel(dueDate(sub))}</span>
                {/if}
                {@render autopayTag(sub)}
              </td>
              <td>{@render status(sub)}</td>
              <td>{@render recordActions(sub)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {#each filtered as sub}
        <article class="card record">
          <header class="record-heading">
            <div class="service">
              {@render serviceMark(sub)}
              <div class="service-details">
                <h2>{sub.name}</h2>
                <p class="detail">{sub.category}</p>
              </div>
            </div>
            {@render status(sub)}
          </header>

          <dl class="record-details">
            <div>
              <dt>Cost</dt>
              <dd>
                <span class="ledger-number">{formatMoney(effectivePrice(sub), sub.currency)}</span>
                <span class="detail">{CADENCE_LABELS[sub.cadence]}</span>
              </dd>
            </div>
            <div>
              <dt>Next renewal</dt>
              <dd>
                {formatDate(dueDate(sub))}
                {#if dueDate(sub)}
                  <span class="detail" class:urgent={daysUntil(dueDate(sub)) <= 3}>{dueLabel(dueDate(sub))}</span>
                {/if}
                {@render autopayTag(sub)}
              </dd>
            </div>
            <div>
              <dt>Payment method</dt>
              <dd>{pmMap.get(sub.paymentId) || 'Unassigned'}</dd>
            </div>
          </dl>

          {@render recordActions(sub, true)}
        </article>
      {/each}
    </div>
  {/if}
</div>

<style>
  .ledger-heading,
  .heading-actions,
  .ledger-tools,
  .ledger-summary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
  }

  .ledger-heading {
    align-items: end;
    gap: 1.25rem;
    padding-block-end: 1.25rem;
    border-block-end: 1px solid var(--ink);
  }

  .heading-actions {
    justify-content: start;
    gap: 0.625rem;
  }

  .filter-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.625rem;
    padding-block: 1rem;
  }

  .search-field {
    position: relative;
    flex: 2 1 13rem;
    min-width: 0;
  }

  .search-field :global(svg) {
    position: absolute;
    inset-inline-start: 0.75rem;
    inset-block-start: 50%;
    transform: translateY(-50%);
    color: var(--muted);
    pointer-events: none;
  }

  .search-field input {
    width: 100%;
    padding-inline-start: 2.25rem;
  }

  .filter-row select {
    flex: 1 1 8rem;
    width: auto;
    min-width: 0;
  }

  .filter-row .payment-filter {
    flex-basis: 10rem;
  }

  .ledger-tools {
    gap: 0.5rem 1rem;
    padding-block: 0.375rem;
    border-block: 1px solid var(--line);
  }

  .status-filters,
  .view-switch,
  .record-actions {
    display: flex;
    align-items: center;
  }

  .status-filters {
    flex-wrap: wrap;
    gap: 0.125rem 0.25rem;
  }

  .status-filters button {
    min-height: 2.25rem;
    padding-inline: 0.5rem;
    border-block-end: 2px solid transparent;
    color: var(--muted);
    font-size: 0.875rem;
    text-align: left;
  }

  .status-filters button:hover,
  .status-filters button[aria-pressed='true'] {
    color: var(--accent);
  }

  .status-filters button[aria-pressed='true'] {
    border-color: var(--accent);
  }

  .filter-count,
  .ledger-summary b,
  .ledger-number,
  .autopay.manual {
    color: var(--accent);
    font-weight: 600;
  }

  .renewal-date,
  .service-mark {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
  }

  .filter-count {
    margin-inline-start: 0.2em;
    font-size: 0.75em;
  }

  .view-switch {
    gap: 1px;
    background-color: var(--line);
    border: 1px solid var(--line);
  }

  .view-switch button {
    border: 0;
    border-radius: 0;
    background-color: var(--paper);
  }

  .view-switch button:hover,
  .view-switch button[aria-pressed='true'] {
    background-color: var(--accent-wash);
    color: var(--accent);
  }

  .ledger-summary {
    gap: 0.375rem 1rem;
    margin-block: 0.875rem;
    color: var(--muted);
    font-size: 0.875rem;
  }

  .ledger-summary b {
    color: var(--ink);
  }

  .table-scroll {
    overflow-x: auto;
    border-block-end: 1px solid var(--ink);
  }

  table {
    width: 100%;
    min-width: 44rem;
    border-collapse: collapse;
    font-size: 0.875rem;
    text-align: left;
  }

  thead {
    border-block: 1px solid var(--ink);
    background: var(--wash);
  }

  thead th {
    font-family: var(--font-mono);
    font-size: 0.75rem;
    font-weight: 500;
  }

  th,
  td {
    padding: 0.875rem 0.75rem;
    text-align: left;
  }

  tbody tr + tr {
    border-block-start: 1px solid var(--line);
  }

  tbody tr:hover,
  tbody tr:focus-within {
    background-color: color-mix(in srgb, var(--sheet) 70%, transparent);
  }

  .actions-heading {
    text-align: right;
  }

  .service {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 0.625rem;
  }

  .service-mark {
    display: grid;
    place-items: center;
    flex: none;
    width: 2.25rem;
    height: 2.25rem;
    border: 1px solid var(--line);
    border-block-start: 2px solid var(--service-color);
    background-color: var(--wash);
    font-size: 0.75rem;
    font-weight: 600;
  }

  .service-details {
    min-width: 0;
  }

  .service-name {
    overflow-wrap: anywhere;
    font-weight: 650;
  }

  .deal {
    margin-inline-start: 0.25rem;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 0.6875rem;
    font-weight: 500;
  }

  .note,
  .detail {
    color: var(--muted);
    font-size: 0.75rem;
    font-weight: 400;
  }

  .note {
    overflow: hidden;
    max-width: 18ch;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .detail {
    display: block;
  }

  .urgent {
    color: var(--accent);
    font-weight: 600;
  }

  .renewal-date {
    font-size: 0.75rem;
    white-space: nowrap;
  }

  .status {
    display: inline-flex;
    align-items: baseline;
    gap: 0.375rem;
    color: var(--muted);
    white-space: nowrap;
    font-size: 0.8125rem;
  }

  .status::before {
    width: 0.375rem;
    height: 0.375rem;
    flex-shrink: 0;
    border: 1px solid currentColor;
    border-radius: 50%;
    content: '';
  }

  .status[data-status='active'] {
    color: var(--ink);
  }

  .status[data-status='active']::before {
    background-color: currentColor;
  }

  .status[data-status='trial'] {
    color: var(--accent);
  }

  .status[data-status='cancelled']::before {
    border-radius: 0;
    border-width: 1px 0 0;
    height: 0;
    align-self: center;
  }

  .record-actions {
    justify-content: end;
    gap: 0.125rem;
  }

  .record-actions .icon-button {
    flex-shrink: 0;
    min-width: 2rem;
    width: 2rem;
    min-height: 2rem;
  }

  .delete-action:hover {
    color: var(--accent);
  }

  .record {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 1rem;
  }

  .record-heading {
    display: flex;
    justify-content: space-between;
    align-items: start;
    gap: 0.625rem;
    padding-block-end: 0.875rem;
    border-block-end: 1px solid var(--ink);
  }

  .record-heading h2 {
    font-family: var(--font-display);
    font-size: 1.25rem;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }

  .record-details {
    margin-block-end: 0.5rem;
  }

  .record-details div {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
    gap: 0.5rem;
    padding-block: 0.625rem;
    border-block-end: 1px solid var(--line);
    font-size: 0.875rem;
  }

  .record-details dt {
    color: var(--muted);
  }

  .record-details dd {
    text-align: right;
    overflow-wrap: anywhere;
  }

  .card-actions {
    margin-block-start: auto;
  }

  .card-actions > :first-child {
    margin-inline-end: auto;
  }

  .text-action {
    display: inline-flex;
    gap: 0.375rem;
    align-items: center;
    min-height: 2.25rem;
    padding-inline: 0.5rem;
    font-size: 0.875rem;
    font-weight: 600;
  }

  .text-action:hover {
    color: var(--accent);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .empty {
    padding: 2.5rem 1.25rem;
    border-inline: 0;
    text-align: center;
  }

  .empty p {
    margin-block-start: 0.5rem;
    color: var(--muted);
  }
</style>

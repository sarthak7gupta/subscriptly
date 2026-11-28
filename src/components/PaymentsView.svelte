<script lang="ts">
  import {
    paymentMethods,
    subscriptions,
    defaultPayment,
    currency,
    setDefaultPaymentMethod
  } from '../lib/store';
  import { formatMoney, effectiveMonthlyPrice } from '../lib/calculations';
  import type { PaymentMethod } from '../lib/types';
  import {
    Plus,
    CreditCard,
    Shield,
    Edit3,
    Trash2,
    AlertTriangle
  } from 'lucide-svelte';

  export let onOpenAddPayment: () => void;
  export let onEditPayment: (pm: PaymentMethod) => void;
  export let onRequestDeletePayment: (pm: PaymentMethod) => void;

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  function isCardExpired(pm: PaymentMethod): boolean {
    if (!pm.expiryYear) return false;
    if (pm.expiryYear < currentYear) return true;
    if (pm.expiryYear === currentYear && (pm.expiryMonth ?? 12) < currentMonth) return true;
    return false;
  }
</script>

<div class="space-y-8">
  <header class="page-heading flex flex-wrap items-end justify-between gap-5">
    <div>
      <h1 class="page-title">Payment methods</h1>
      <p class="muted mt-3 max-w-prose">See which cards, wallets, and accounts your subscriptions charge.</p>
    </div>
    <button type="button" onclick={onOpenAddPayment} class="btn btn-primary">
      <Plus class="w-4 h-4" aria-hidden="true" />
      Add payment method
    </button>
  </header>

  <aside class="flex items-start gap-3 border-l-2 border-[var(--accent)] bg-[var(--wash)] px-4 py-3 text-sm">
    <Shield class="w-4 h-4 accent shrink-0 mt-0.5" aria-hidden="true" />
    <p>Use a nickname and the last four digits to identify a card. Never enter full card numbers, security codes, PINs, or passwords.</p>
  </aside>

  <section aria-labelledby="payment-register">
    <div class="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--rule)]">
      <h2 class="section-heading" id="payment-register">Payment register</h2>
      <span class="eyebrow muted">Monthly spend</span>
    </div>

    {#if $paymentMethods.length === 0}
      <div class="py-12 text-center border-b border-[var(--line)]">
        <CreditCard class="w-7 h-7 accent mx-auto mb-3" aria-hidden="true" />
        <h3 class="section-heading">No payment methods</h3>
        <p class="muted mt-2 text-sm">Add a card or wallet to link it to subscriptions.</p>
      </div>
    {:else}
      <ul>
        {#each $paymentMethods as pm (pm.id)}
          {@const linked = $subscriptions.filter(s => s.paymentId === pm.id && s.status !== 'cancelled')}
          {@const monthlySpend = linked.filter(s => s.status !== 'paused').reduce((sum, s) => sum + effectiveMonthlyPrice(s), 0)}
          {@const expired = isCardExpired(pm)}
          {@const isDefault = pm.id === $defaultPayment || pm.isDefault}

          <li class="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] gap-x-6 gap-y-3 py-5 border-b border-[var(--line)]">
            <div class="min-w-0">
              <div class="eyebrow muted flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>{pm.brand}</span>
                {#if pm.last4}
                  <span>Ending {pm.last4}</span>
                {/if}
                {#if isDefault}
                  <span class="accent">Default</span>
                {/if}
                {#if expired}
                  <span class="inline-flex items-center gap-1 text-rose-700 dark:text-rose-300">
                    <AlertTriangle class="w-3 h-3" aria-hidden="true" /> Expired
                  </span>
                {/if}
              </div>
              <h3 class="mt-1 text-2xl leading-tight [font-family:var(--font-display)] [overflow-wrap:anywhere]">{pm.nickname}</h3>
              <p class="muted mt-1 text-xs font-mono">
                <span class="capitalize">{pm.type}</span>
                {#if pm.expiryMonth && pm.expiryYear}
                  <span class="ml-2">Expires {String(pm.expiryMonth).padStart(2, '0')}/{String(pm.expiryYear).slice(-2)}</span>
                {/if}
              </p>
            </div>

            <div class="sm:col-start-1 sm:row-start-2 lg:col-start-2 lg:row-start-1 lg:border-l border-[var(--line)] lg:pl-5 min-w-0">
              <p class="eyebrow muted">{linked.length} linked {linked.length === 1 ? 'subscription' : 'subscriptions'}</p>
              {#if linked.length > 0}
                <ul class="mt-2 flex flex-wrap gap-1.5">
                  {#each linked as sub (sub.id)}
                    <li class="inline-flex max-w-full items-center gap-1.5 border border-[var(--line)] px-2 py-1 text-xs">
                      <span class="w-1.5 h-1.5 shrink-0 bg-[var(--accent)]" style:background-color={sub.color || undefined}></span>
                      <span class="[overflow-wrap:anywhere]">{sub.name}</span>
                    </li>
                  {/each}
                </ul>
              {/if}
            </div>

            <div class="flex flex-wrap items-center sm:items-end justify-between sm:flex-col sm:col-start-2 sm:row-span-2 sm:row-start-1 lg:col-start-3 lg:row-span-1 gap-2">
              <p class="font-mono font-medium [overflow-wrap:anywhere]">
                {formatMoney(monthlySpend, $currency)}<span class="muted text-xs">/mo</span>
              </p>

              <div class="flex flex-wrap items-center justify-end gap-1">
                {#if pm.id !== $defaultPayment}
                  <button
                    type="button"
                    onclick={() => setDefaultPaymentMethod(pm.id)}
                    class="btn btn-secondary"
                  >
                    Make default
                  </button>
                {/if}
                <button
                  type="button"
                  onclick={() => onEditPayment(pm)}
                  class="icon-button"
                  aria-label={`Edit ${pm.nickname}`}
                  title="Edit payment method"
                >
                  <Edit3 class="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onclick={() => onRequestDeletePayment(pm)}
                  class="icon-button text-rose-700 dark:text-rose-300"
                  aria-label={`Delete ${pm.nickname}`}
                  title="Delete payment method"
                >
                  <Trash2 class="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>

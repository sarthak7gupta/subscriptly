<script lang="ts">
  import '../styles/dialog.css';
  import {
    currency as globalCurrency,
    paymentMethods,
    defaultPayment,
    addSubscription,
    updateSubscription
  } from '../lib/store';
  import {
    CATEGORIES,
    type Subscription,
    type Cadence,
    type SubscriptionStatus,
    type OfferType,
    type OfferDuration,
    type Currency
  } from '../lib/types';
  import type { SubscriptionDraft } from '../lib/webmcp';
  import { CADENCE_LABELS, CURRENCY_SYMBOLS } from '../lib/calculations';
  import { X, AlertCircle } from 'lucide-svelte';

  export let show: boolean = false;
  export let editingSub: Subscription | null = null;
  export let draft: SubscriptionDraft | null = null;
  export let onClose: () => void;

  const colorPalette = [
    { name: 'Indigo', value: '#6366f1' },
    { name: 'Pink', value: '#ec4899' },
    { name: 'Violet', value: '#8b5cf6' },
    { name: 'Cyan', value: '#06b6d4' },
    { name: 'Emerald', value: '#10b981' },
    { name: 'Amber', value: '#f59e0b' },
    { name: 'Red', value: '#ef4444' },
    { name: 'Blue', value: '#3b82f6' },
    { name: 'Slate', value: '#64748b' }
  ];

  let name = '';
  let category = CATEGORIES[0];
  let currency: Currency = $globalCurrency;
  let regularPrice: number = 0;
  let cadence: Cadence = 'monthly';
  let customDays: number = 30;
  let nextDate = new Date().toISOString().slice(0, 10);
  let status: SubscriptionStatus = 'active';
  let paymentId = $defaultPayment || '';
  let autopay = true;
  let paidUntil = '';
  let offerType: OfferType = 'none';
  let offerPrice: number = 0;
  let offerEnd: string = '';
  let couponCode = '';
  let offerDuration: OfferDuration = 'first_month';
  let reminderDays = 3;
  let notes = '';
  let color = colorPalette[0].value;
  let formError = '';
  let dialog: HTMLDialogElement;

  $: if (dialog) {
    if (show && !dialog.open) dialog.showModal();
    else if (!show && dialog.open) dialog.close();
  }

  function initializeForm(
    sub: Subscription | null,
    suggested: SubscriptionDraft | null,
    workspaceCurrency: Currency,
    defaultPaymentId: string,
    firstPaymentId?: string
  ) {
    name = suggested?.name ?? sub?.name ?? '';
    category = suggested?.category ?? sub?.category ?? CATEGORIES[0];
    currency = suggested?.currency ?? sub?.currency ?? workspaceCurrency;
    regularPrice = suggested?.regularPrice ?? sub?.regularPrice ?? 0;
    cadence = suggested?.cadence ?? sub?.cadence ?? 'monthly';
    customDays = suggested?.customDays ?? sub?.customDays ?? 30;
    nextDate = suggested?.nextDate ?? sub?.nextDate ?? new Date().toISOString().slice(0, 10);
    status = suggested?.status ?? sub?.status ?? 'active';
    paymentId = sub ? sub.paymentId || '' : defaultPaymentId || firstPaymentId || '';
    autopay = suggested?.autopay ?? sub?.autopay ?? true;
    paidUntil = suggested?.paidUntil ?? sub?.paidUntil ?? '';
    offerType = sub?.offerType ?? 'none';
    offerPrice = sub?.offerPrice ?? 0;
    offerEnd = sub?.offerEnd ?? '';
    couponCode = sub?.couponCode ?? '';
    offerDuration = sub?.offerDuration ?? 'first_month';
    reminderDays = sub?.reminderDays ?? 3;
    notes = sub?.notes ?? '';
    color = sub
      ? sub.color || colorPalette[0].value
      : colorPalette[Math.floor(Math.random() * colorPalette.length)].value;
    formError = '';
  }

  $: if (show) initializeForm(editingSub, draft, $globalCurrency, $defaultPayment, $paymentMethods[0]?.id);

  function handleSave() {
    if (!name.trim()) {
      formError = 'Please provide a subscription name.';
      return;
    }
    if (regularPrice < 0) {
      formError = 'Regular price cannot be negative.';
      return;
    }

    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map(w => w[0])
      .join('')
      .toUpperCase();

    const payload = {
      name: name.trim(),
      category,
      currency,
      regularPrice: Number(regularPrice) || 0,
      currentPrice: offerType === 'free' && status === 'trial' ? 0 : (offerType !== 'none' && typeof offerPrice === 'number' ? Number(offerPrice) : Number(regularPrice)),
      cadence,
      customDays: cadence === 'custom' ? Number(customDays) || 30 : undefined,
      nextDate: nextDate || new Date().toISOString().slice(0, 10),
      status,
      paymentId,
      autopay,
      paidUntil: paidUntil || undefined,
      offerType,
      offerPrice: offerType !== 'none' ? Number(offerPrice) : undefined,
      offerEnd: offerType !== 'none' && offerEnd ? offerEnd : undefined,
      couponCode: offerType !== 'none' && couponCode ? couponCode.trim() : undefined,
      offerDuration: offerType !== 'none' ? offerDuration : undefined,
      reminderDays: Number(reminderDays) || 3,
      notes: notes.trim() || undefined,
      color,
      initials
    };

    if (editingSub) {
      updateSubscription({ ...editingSub, ...payload });
    } else {
      addSubscription(payload);
    }

    onClose();
  }
</script>

<dialog
  bind:this={dialog}
  oncancel={(event) => { event.preventDefault(); onClose(); }}
  aria-labelledby="subscription-dialog-title"
  class="modal max-w-xl open:flex flex-col"
>
  <header class="modal-header">
    <h2 id="subscription-dialog-title" class="section-heading">
      {editingSub ? 'Edit subscription' : 'New subscription'}
    </h2>
    <button
      type="button"
      onclick={onClose}
      aria-label="Close subscription form"
      class="icon-button shrink-0"
    >
      <X class="w-5 h-5" />
    </button>
  </header>

  <form onsubmit={(event) => { event.preventDefault(); handleSave(); }} class="flex min-h-0 flex-col">
    <div class="modal-body space-y-5">
      {#if draft}
        <p class="border-l-2 border-[var(--accent)] bg-[var(--accent-wash)] px-3 py-2 text-sm">
          An agent filled in this form. Review the details before saving.
        </p>
      {/if}
      {#if formError}
        <div class="form-error" role="alert">
          <AlertCircle class="w-4 h-4 shrink-0" />
          <span>{formError}</span>
        </div>
      {/if}

      <!-- Name & Category -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="sub-name-input" class="mb-1.5 block text-sm font-semibold">
            Service name *
          </label>
          <input
            id="sub-name-input"
            type="text"
            placeholder="e.g. Netflix, ChatGPT, Spotify"
            bind:value={name}
            required
            class="input min-w-0 w-full"
          />
        </div>

        <div>
          <label for="sub-category-select" class="mb-1.5 block text-sm font-semibold">
            Category
          </label>
          <select
            id="sub-category-select"
            bind:value={category}
            class="select min-w-0 w-full"
          >
            {#each CATEGORIES as cat}
              <option value={cat}>{cat}</option>
            {/each}
          </select>
        </div>
      </div>

      <!-- Price & Cadence -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="sub-currency-select" class="mb-1.5 block text-sm font-semibold">
            Currency
          </label>
          <select id="sub-currency-select" bind:value={currency} class="select min-w-0 w-full">
            {#each Object.entries(CURRENCY_SYMBOLS) as [code, symbol] (code)}
              <option value={code}>{code} ({symbol})</option>
            {/each}
          </select>
        </div>

        <div>
          <label for="sub-regular-price-input" class="mb-1.5 block text-sm font-semibold">
            Regular price ({CURRENCY_SYMBOLS[currency]})
          </label>
          <input
            id="sub-regular-price-input"
            type="number"
            step="any"
            min="0"
            bind:value={regularPrice}
            class="input min-w-0 w-full font-mono"
          />
        </div>

        <div>
          <label for="sub-cadence-select" class="mb-1.5 block text-sm font-semibold">
            Billing cadence
          </label>
          <select
            id="sub-cadence-select"
            bind:value={cadence}
            class="select min-w-0 w-full"
          >
            {#each Object.entries(CADENCE_LABELS) as [val, lbl]}
              <option value={val}>{lbl}</option>
            {/each}
          </select>
        </div>

        <div>
          <label for="sub-next-date-input" class="mb-1.5 block text-sm font-semibold">
            Next renewal
          </label>
          <input
            id="sub-next-date-input"
            type="date"
            bind:value={nextDate}
            class="input min-w-0 w-full"
          />
        </div>
      </div>

      {#if cadence === 'custom'}
        <div>
          <label for="sub-custom-days-input" class="mb-1.5 block text-sm font-semibold">
            Days between renewals
          </label>
          <input
            id="sub-custom-days-input"
            type="number"
            min="1"
            bind:value={customDays}
            class="input min-w-0 w-full"
          />
        </div>
      {/if}

      <!-- Status & Payment Method -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="sub-status-select" class="mb-1.5 block text-sm font-semibold">
            Plan status
          </label>
          <select
            id="sub-status-select"
            bind:value={status}
            class="select min-w-0 w-full"
          >
            <option value="active">Active</option>
            <option value="trial">Free Trial</option>
            <option value="paused">Paused</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div>
          <label for="sub-payment-method-select" class="mb-1.5 block text-sm font-semibold">
            Payment method
          </label>
          <select
            id="sub-payment-method-select"
            bind:value={paymentId}
            class="select min-w-0 w-full"
          >
            <option value="">Unassigned</option>
            {#each $paymentMethods as pm}
              <option value={pm.id}>{pm.nickname} ({pm.brand})</option>
            {/each}
          </select>
        </div>
      </div>

      <div class="flex items-start gap-2.5">
        <input type="checkbox" id="sub-autopay" bind:checked={autopay} class="mt-0.5 size-4 shrink-0 accent-[var(--accent)]" />
        <label for="sub-autopay" class="cursor-pointer text-sm font-semibold">
          Autopay is on
          <span class="muted block font-normal">Turn off if you must pay by hand when the term ends. You will get a reminder.</span>
        </label>
      </div>

      <div>
        <label for="sub-paid-until" class="mb-1.5 block text-sm font-semibold">Already paid until (optional)</label>
        <input id="sub-paid-until" type="date" bind:value={paidUntil} class="input min-w-0 w-full sm:w-1/2" />
        <p class="muted mt-1 text-xs">Prepaid for several cycles? Nothing is due, and no reminder is sent, until this date.</p>
      </div>

      <!-- Promotional Offer & Trial Settings -->
      <fieldset class="border border-[var(--line)] px-4 pb-4 pt-2">
        <legend class="px-2 font-display text-lg font-medium">Offers and trials</legend>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="sub-offer-type-select" class="mb-1.5 block text-sm font-semibold">
              Offer type
            </label>
            <select
              id="sub-offer-type-select"
              bind:value={offerType}
              class="select min-w-0 w-full"
            >
              <option value="none">No promotion (Standard pricing)</option>
              <option value="free">Free trial</option>
              <option value="intro">Introductory discounted rate</option>
              <option value="coupon">Coupon / Discount code</option>
              <option value="student">Student / Member discount</option>
              <option value="lifetime">One-time / Lifetime deal</option>
            </select>
          </div>

          {#if offerType !== 'none'}
            <div>
              <label for="sub-offer-end-input" class="mb-1.5 block text-sm font-semibold">
                End date
              </label>
              <input
                id="sub-offer-end-input"
                type="date"
                bind:value={offerEnd}
                class="input min-w-0 w-full"
              />
            </div>

            {#if offerType !== 'free'}
              <div>
                <label for="sub-offer-price-input" class="mb-1.5 block text-sm font-semibold">
                  Offer price ({CURRENCY_SYMBOLS[currency]})
                </label>
                <input
                  id="sub-offer-price-input"
                  type="number"
                  step="any"
                  min="0"
                  bind:value={offerPrice}
                  class="input min-w-0 w-full font-mono"
                />
              </div>
            {/if}

            <div>
              <label for="sub-coupon-code-input" class="mb-1.5 block text-sm font-semibold">
                Coupon code (optional)
              </label>
              <input
                id="sub-coupon-code-input"
                type="text"
                placeholder="e.g. SUMMER50"
                bind:value={couponCode}
                class="input min-w-0 w-full font-mono uppercase"
              />
            </div>
          {/if}
        </div>
      </fieldset>

      <!-- Color Tag Picker -->
      <fieldset>
        <legend class="mb-2 text-sm font-semibold">Badge color</legend>
        <div class="flex flex-wrap items-center gap-2.5">
          {#each colorPalette as swatch}
            <button
              type="button"
              onclick={() => color = swatch.value}
              class="size-7 border border-black/10"
              style:background-color={swatch.value}
              aria-label={swatch.name}
              aria-pressed={color === swatch.value}
            ></button>
          {/each}
        </div>
      </fieldset>

      <!-- Notes -->
      <div>
        <label for="sub-notes-input" class="mb-1.5 block text-sm font-semibold">
          Notes (optional)
        </label>
        <input
          id="sub-notes-input"
          type="text"
          placeholder="e.g. Shared with family, cancel before trip"
          bind:value={notes}
          class="input min-w-0 w-full"
        />
      </div>
    </div>

    <footer class="modal-actions">
      <button
        type="button"
        onclick={onClose}
        class="btn btn-secondary"
      >
        Cancel
      </button>
      <button
        type="submit"
        class="btn btn-primary"
      >
        {editingSub ? 'Save changes' : 'Create subscription'}
      </button>
    </footer>
  </form>
</dialog>

<style>
  button[aria-pressed='true'] {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  button[aria-pressed='true']:focus-visible {
    outline: 2px solid var(--accent);
  }
</style>

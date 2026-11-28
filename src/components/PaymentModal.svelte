<script lang="ts">
  import '../styles/dialog.css';
  import {
    defaultPayment,
    addPaymentMethod,
    updatePaymentMethod
  } from '../lib/store';
  import type { PaymentMethod, PaymentType, CardBrand } from '../lib/types';
  import { X, AlertCircle } from 'lucide-svelte';

  export let show: boolean = false;
  export let editingPayment: PaymentMethod | null = null;
  export let onClose: () => void;

  let nickname = '';
  let type: PaymentType = 'card';
  let brand: CardBrand = 'Visa';
  let last4 = '';
  let expiryMonth: number | undefined = undefined;
  let expiryYear: number | undefined = undefined;
  let notes = '';
  let isDefault = false;
  let formError = '';
  let dialog: HTMLDialogElement;

  $: if (dialog) {
    if (show && !dialog.open) dialog.showModal();
    else if (!show && dialog.open) dialog.close();
  }

  const brands: CardBrand[] = [
    'Visa',
    'Mastercard',
    'Amex',
    'RuPay',
    'Discover',
    'UPI',
    'PayPal',
    'Apple',
    'Google',
    'Bank',
    'Other'
  ];

  $: if (editingPayment) {
    nickname = editingPayment.nickname;
    type = editingPayment.type;
    brand = editingPayment.brand;
    last4 = editingPayment.last4 || '';
    expiryMonth = editingPayment.expiryMonth;
    expiryYear = editingPayment.expiryYear;
    notes = editingPayment.notes || '';
    isDefault = editingPayment.id === $defaultPayment || Boolean(editingPayment.isDefault);
    formError = '';
  } else {
    nickname = '';
    type = 'card';
    brand = 'Visa';
    last4 = '';
    expiryMonth = undefined;
    expiryYear = undefined;
    notes = '';
    isDefault = false;
    formError = '';
  }

  function handleSave() {
    if (!nickname.trim()) {
      formError = 'Please provide a nickname for this payment method.';
      return;
    }

    if (type === 'card' && last4 && !/^\d{4}$/.test(last4.trim())) {
      formError = 'Please enter exactly the last 4 digits of the card.';
      return;
    }

    const payload = {
      nickname: nickname.trim(),
      type,
      brand,
      last4: last4.trim() ? last4.trim().slice(-4) : undefined,
      expiryMonth: expiryMonth ? Number(expiryMonth) : undefined,
      expiryYear: expiryYear ? Number(expiryYear) : undefined,
      notes: notes.trim() || undefined,
      isDefault
    };

    if (editingPayment) {
      updatePaymentMethod({ ...editingPayment, ...payload });
    } else {
      addPaymentMethod(payload);
    }

    onClose();
  }
</script>

<dialog
  bind:this={dialog}
  oncancel={(event) => { event.preventDefault(); onClose(); }}
  aria-labelledby="payment-dialog-title"
  class="modal max-w-lg open:flex flex-col"
>
  <header class="modal-header">
    <h2 id="payment-dialog-title" class="section-heading">
      {editingPayment ? 'Edit payment method' : 'New payment method'}
    </h2>
    <button
      type="button"
      onclick={onClose}
      aria-label="Close payment method form"
      class="icon-button shrink-0"
    >
      <X class="w-5 h-5" />
    </button>
  </header>

  <form onsubmit={(event) => { event.preventDefault(); handleSave(); }} class="flex min-h-0 flex-col">
    <div class="modal-body space-y-4">
      {#if formError}
        <div class="form-error" role="alert">
          <AlertCircle class="w-4 h-4 shrink-0" />
          <span>{formError}</span>
        </div>
      {/if}

      <!-- Nickname -->
      <div>
        <label for="pm-nickname-input" class="mb-1.5 block text-sm font-semibold">
          Nickname *
        </label>
        <input
          id="pm-nickname-input"
          type="text"
          placeholder="e.g. HDFC Regalia, Apple ID, GPay UPI"
          bind:value={nickname}
          required
          class="input min-w-0 w-full"
        />
      </div>

      <!-- Type & Brand -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label for="pm-type-select" class="mb-1.5 block text-sm font-semibold">
            Type
          </label>
          <select
            id="pm-type-select"
            bind:value={type}
            class="select min-w-0 w-full"
          >
            <option value="card">Credit / Debit Card</option>
            <option value="upi">UPI AutoPay</option>
            <option value="platform">App Store / Apple / Google</option>
            <option value="paypal">PayPal</option>
            <option value="bank">Direct Bank Mandate</option>
          </select>
        </div>

        <div>
          <label for="pm-brand-select" class="mb-1.5 block text-sm font-semibold">
            Network
          </label>
          <select
            id="pm-brand-select"
            bind:value={brand}
            class="select min-w-0 w-full"
          >
            {#each brands as b}
              <option value={b}>{b}</option>
            {/each}
          </select>
        </div>
      </div>

      <!-- Last 4 & Expiry -->
      {#if type === 'card'}
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label for="pm-last4-input" class="mb-1.5 block text-sm font-semibold">
              Last 4 digits
            </label>
            <input
              id="pm-last4-input"
              type="text"
              inputmode="numeric"
              maxlength="4"
              placeholder="4821"
              bind:value={last4}
              class="input min-w-0 w-full font-mono"
            />
          </div>

          <div>
            <label for="pm-exp-month-input" class="mb-1.5 block text-sm font-semibold">
              Exp. month
            </label>
            <input
              id="pm-exp-month-input"
              type="number"
              min="1"
              max="12"
              placeholder="08"
              bind:value={expiryMonth}
              class="input min-w-0 w-full font-mono"
            />
          </div>

          <div>
            <label for="pm-exp-year-input" class="mb-1.5 block text-sm font-semibold">
              Exp. year
            </label>
            <input
              id="pm-exp-year-input"
              type="number"
              min="2024"
              max="2040"
              placeholder="2028"
              bind:value={expiryYear}
              class="input min-w-0 w-full font-mono"
            />
          </div>
        </div>
      {/if}

      <!-- Notes -->
      <div>
        <label for="pm-notes-input" class="mb-1.5 block text-sm font-semibold">
          Notes (optional)
        </label>
        <input
          id="pm-notes-input"
          type="text"
          placeholder="e.g. Cashback rewards card, business expenses"
          bind:value={notes}
          class="input min-w-0 w-full"
        />
      </div>

      <!-- Default Checkbox -->
      <div class="flex items-center gap-2.5 pt-1">
        <input
          type="checkbox"
          id="isDefault"
          bind:checked={isDefault}
          class="size-4 accent-[var(--accent)]"
        />
        <label for="isDefault" class="cursor-pointer text-sm font-semibold">
          Set as default payment method
        </label>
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
        {editingPayment ? 'Save changes' : 'Create payment method'}
      </button>
    </footer>
  </form>
</dialog>

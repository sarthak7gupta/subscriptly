<script lang="ts">
  import {
    currency,
    defaultPayment,
    paymentMethods,
    subscriptions,
    theme,
    triggerCSVExport,
    triggerJSONBackup,
    loadDemoData,
    showToast
  } from '../lib/store';
  import { validateBackupJSON } from '../lib/storage';
  import { CURRENCY_SYMBOLS } from '../lib/calculations';
  import type { Currency } from '../lib/types';
  import {
    Download,
    Upload,
    RotateCcw,
    Trash2,
    CheckCircle2,
    Moon,
    Sun,
    Laptop
  } from 'lucide-svelte';

  export let onRequestClearData: () => void;
  export let agentAccessAvailable: boolean;
  export let agentAccessEnabled: boolean;
  export let agentAccessPending: boolean;
  export let agentAccessError: string;
  export let onToggleAgentAccess: () => void;

  const currencies: Currency[] = ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'JPY', 'SGD'];
  const themes = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Laptop }
  ] as const;

  let fileInputRef: HTMLInputElement | null = null;
  let restoreFileError: string | null = null;
  let restoreSuccessMsg: string | null = null;

  function handleFileSelected(e: Event) {
    restoreFileError = null;
    restoreSuccessMsg = null;
    const target = e.target as HTMLInputElement;
    const file = target.files && target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = reader.result as string;
      const result = validateBackupJSON(content);
      if (!result.valid || !result.data) {
        restoreFileError = result.error || 'Failed to parse JSON backup file.';
        showToast(restoreFileError, 'error');
        return;
      }

      // Apply restored data
      subscriptions.set(result.data.subscriptions);
      paymentMethods.set(result.data.paymentMethods);
      if (result.data.currency) currency.set(result.data.currency);
      if (result.data.defaultPayment) defaultPayment.set(result.data.defaultPayment);

      restoreSuccessMsg = `Successfully restored ${result.data.subscriptions.length} subscriptions and ${result.data.paymentMethods.length} payment methods!`;
      showToast(restoreSuccessMsg, 'success');
      target.value = '';
    };

    reader.readAsText(file);
  }

  function handleThemeChange(newTheme: 'light' | 'dark' | 'system') {
    theme.set(newTheme);
    if (typeof document !== 'undefined') {
      if (newTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else if (newTheme === 'light') {
        document.documentElement.classList.remove('dark');
      } else {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (prefersDark) document.documentElement.classList.add('dark');
        else document.documentElement.classList.remove('dark');
      }
    }
  }
</script>

<div class="space-y-9">
  <header class="page-heading">
    <h1 class="page-title">Settings & data</h1>
    <p class="muted mt-3 max-w-prose">Set your workspace preferences and manage the records stored in this browser.</p>
  </header>

  <section aria-labelledby="preferences-heading">
    <h2 id="preferences-heading" class="section-heading pb-3 border-b border-[var(--rule)]">Preferences</h2>

    <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(15rem,1fr)] sm:gap-6 sm:items-center py-5 border-b border-[var(--line)]">
      <div>
        <label for="currency-select" class="font-semibold">Workspace currency</label>
        <p id="currency-description" class="muted mt-1 text-sm">Used for spending totals and reports.</p>
      </div>
      <select id="currency-select" bind:value={$currency} class="select" aria-describedby="currency-description">
        {#each currencies as c}
          <option value={c}>{c} ({CURRENCY_SYMBOLS[c]})</option>
        {/each}
      </select>
    </div>

    <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(15rem,1fr)] sm:gap-6 sm:items-center py-5 border-b border-[var(--line)]">
      <div>
        <label for="default-payment-select" class="font-semibold">Default payment method</label>
        <p id="default-payment-description" class="muted mt-1 text-sm">Preselected when you add a subscription.</p>
      </div>
      <select id="default-payment-select" bind:value={$defaultPayment} class="select" aria-describedby="default-payment-description">
        <option value="">None selected</option>
        {#each $paymentMethods as pm (pm.id)}
          <option value={pm.id}>{pm.nickname} ({pm.brand})</option>
        {/each}
      </select>
    </div>

    <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(15rem,1fr)] sm:gap-6 sm:items-center py-5 border-b border-[var(--line)]">
      <div>
        <p id="appearance-label" class="font-semibold">Appearance</p>
        <p class="muted mt-1 text-sm">Follow your device or choose a theme.</p>
      </div>
      <div class="flex flex-wrap gap-1.5" role="group" aria-labelledby="appearance-label">
        {#each themes as option (option.id)}
          <button
            type="button"
            onclick={() => handleThemeChange(option.id)}
            aria-pressed={$theme === option.id}
            class="btn {$theme === option.id ? 'btn-primary' : 'btn-secondary'}"
          >
            <option.icon class="w-4 h-4" aria-hidden="true" />
            {option.label}
          </button>
        {/each}
      </div>
    </div>
  </section>

  <section aria-labelledby="agent-access-heading">
    <h2 id="agent-access-heading" class="section-heading pb-3 border-b border-[var(--rule)]">Agent access</h2>
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5 border-b border-[var(--line)]">
      <div class="max-w-prose">
        {#if agentAccessAvailable}
          <p class="muted text-sm">Let a compatible browser agent read subscriptions in this tab and request changes for your review. Access turns off when you reload or close the tab.</p>
        {:else}
          <p class="muted text-sm">This tab does not support WebMCP. A browser-enabled agent can still use the regular Subscriptly interface.</p>
        {/if}
        {#if agentAccessError}
          <p role="alert" class="accent mt-2 text-sm">{agentAccessError}</p>
        {/if}
      </div>
      {#if agentAccessAvailable}
        <button type="button" class="btn {agentAccessEnabled ? 'btn-secondary' : 'btn-primary'}"
          onclick={onToggleAgentAccess} disabled={agentAccessPending}>
          {agentAccessPending ? 'Enabling access…' : agentAccessEnabled ? 'Disable agent access' : 'Enable agent access'}
        </button>
      {/if}
    </div>
  </section>

  <section aria-labelledby="backup-heading">
    <h2 id="backup-heading" class="section-heading pb-3 border-b border-[var(--rule)]">Backup & export</h2>

    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5 border-b border-[var(--line)]">
      <div>
        <p class="font-semibold">Back up your workspace</p>
        <p class="muted mt-1 text-sm">Save subscriptions and payment methods to a JSON file.</p>
      </div>
      <button type="button" onclick={triggerJSONBackup} class="btn btn-primary">
        <Download class="w-4 h-4" aria-hidden="true" />
        Download JSON backup
      </button>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5 border-b border-[var(--line)]">
      <div>
        <p class="font-semibold">Export subscriptions</p>
        <p class="muted mt-1 text-sm">Save your subscription list as a spreadsheet-friendly CSV.</p>
      </div>
      <button type="button" onclick={triggerCSVExport} class="btn btn-secondary">
        <Download class="w-4 h-4" aria-hidden="true" />
        Export CSV
      </button>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5 border-b border-[var(--line)]">
      <div>
        <p class="font-semibold">Restore a backup</p>
        <p class="muted mt-1 text-sm">Replace your current workspace with a Subscriptly JSON backup.</p>
      </div>
      <button type="button" onclick={() => fileInputRef?.click()} class="btn btn-secondary">
        <Upload class="w-4 h-4" aria-hidden="true" />
        Restore from JSON
      </button>
      <input type="file" accept=".json" bind:this={fileInputRef} onchange={handleFileSelected} class="hidden" />
    </div>

    {#if restoreFileError}
      <p class="mt-4 px-4 py-3 bg-rose-100 dark:bg-rose-950 border-l-2 border-rose-700 dark:border-rose-300 text-sm text-rose-800 dark:text-rose-100">
        <strong>Restore failed.</strong> {restoreFileError}
      </p>
    {/if}

    {#if restoreSuccessMsg}
      <p class="mt-4 px-4 py-3 bg-emerald-100 dark:bg-emerald-950 border-l-2 border-emerald-700 dark:border-emerald-300 text-sm text-emerald-800 dark:text-emerald-100 flex items-center gap-2">
        <CheckCircle2 class="w-4 h-4 shrink-0" aria-hidden="true" />
        {restoreSuccessMsg}
      </p>
    {/if}
  </section>

  <section aria-labelledby="reset-heading">
    <h2 id="reset-heading" class="section-heading pb-3 border-b border-[var(--rule)]">Reset workspace</h2>

    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5 border-b border-[var(--line)]">
      <div>
        <p class="font-semibold">Load demo data</p>
        <p class="muted mt-1 text-sm">Replace your current subscriptions and payment methods with sample records.</p>
      </div>
      <button type="button" onclick={loadDemoData} class="btn btn-secondary">
        <RotateCcw class="w-4 h-4" aria-hidden="true" />
        Load demo data
      </button>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5 border-b border-[var(--line)]">
      <div>
        <p class="font-semibold">Clear workspace data</p>
        <p class="muted mt-1 text-sm">Delete all saved subscriptions and payment methods in this browser.</p>
      </div>
      <button type="button" onclick={onRequestClearData} class="btn btn-danger">
        <Trash2 class="w-4 h-4" aria-hidden="true" />
        Clear workspace data
      </button>
    </div>
  </section>
</div>

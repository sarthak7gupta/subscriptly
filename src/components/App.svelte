<script lang="ts">
  import {
    activeTab,
    subscriptions,
    paymentMethods,
    loadDemoData,
    deleteSubscription,
    deletePaymentMethod,
    clearWorkspaceData,
    clearDemoData,
    hasDemoData,
    showToast
  } from '../lib/store';
  import { onMount } from 'svelte';
  import { linkedRenewal } from '../lib/lifeos';
  import { get } from 'svelte/store';
  import { daysUntil, formatMoney, effectivePrice, dueDate } from '../lib/calculations';
  import type { Subscription, PaymentMethod } from '../lib/types';
  import type { ModelContext, SubscriptionDraft } from '../lib/webmcp';
  import Header from './Header.svelte';
  import OverviewView from './OverviewView.svelte';
  import SubscriptionsView from './SubscriptionsView.svelte';
  import CalendarView from './CalendarView.svelte';
  import PaymentsView from './PaymentsView.svelte';
  import OffersView from './OffersView.svelte';
  import InsightsView from './InsightsView.svelte';
  import SettingsView from './SettingsView.svelte';
  import SubscriptionModal from './SubscriptionModal.svelte';
  import PaymentModal from './PaymentModal.svelte';
  import DeleteConfirmModal from './DeleteConfirmModal.svelte';
  import Toast from './Toast.svelte';

  onMount(() => {
    modelContext = (document as Document & { modelContext?: ModelContext }).modelContext;
    function openLinkedRenewal() {
      const id = linkedRenewal(window.location.hash);
      if (!id) return false;
      activeTab.set('subscriptions');
      const sub = get(subscriptions).find(entry => entry.id === id);
      if (sub) handleEditSub(sub);
      else showToast('This subscription is unavailable in this browser.', 'info');
      return true;
    }
    window.addEventListener('hashchange', openLinkedRenewal);
    const openedFromLifeOS = openLinkedRenewal();
    // Proactive alert on load: warn user if any trial or renewal is ending soon
    const allSubs = get(subscriptions);
    const urgentTrial = allSubs.find(
      s => s.status === 'trial' && s.offerEnd && daysUntil(s.offerEnd) >= 0 && daysUntil(s.offerEnd) <= 7
    );

    if (!openedFromLifeOS && urgentTrial && urgentTrial.offerEnd) {
      const days = daysUntil(urgentTrial.offerEnd);
      const timeStr = days === 0 ? 'today' : `in ${days} day${days === 1 ? '' : 's'}`;
      setTimeout(() => {
        showToast(
          `⚠️ ${urgentTrial.name} trial ends ${timeStr}. Cancel or renew to avoid surprises.`,
          'info'
        );
      }, 800);
    } else if (!openedFromLifeOS) {
      const urgentRenewal = allSubs.find(
        s => s.status === 'active' && dueDate(s) && daysUntil(dueDate(s)) >= 0 && daysUntil(dueDate(s)) <= 3
      );
      if (urgentRenewal && dueDate(urgentRenewal)) {
        const days = daysUntil(dueDate(urgentRenewal));
        const timeStr = days === 0 ? 'today' : `in ${days} day${days === 1 ? '' : 's'}`;
        setTimeout(() => {
          showToast(
            `🔔 ${urgentRenewal.name} renews ${timeStr} (${formatMoney(effectivePrice(urgentRenewal), urgentRenewal.currency)}).`,
            'info'
          );
        }, 800);
      }
    }
    return () => {
      window.removeEventListener('hashchange', openLinkedRenewal);
      agentRegistration?.abort();
    };
  });

  let modelContext: ModelContext | undefined;
  let agentRegistration: AbortController | undefined;
  let agentAccessEnabled = false;
  let agentAccessPending = false;
  let agentAccessError = '';

  async function toggleAgentAccess() {
    if (agentAccessPending || !modelContext) return;
    if (agentRegistration) {
      agentRegistration.abort();
      agentRegistration = undefined;
      agentAccessEnabled = false;
      return;
    }

    const controller = new AbortController();
    agentRegistration = controller;
    agentAccessPending = true;
    agentAccessError = '';
    try {
      const { registerSubscriptionTools } = await import('../lib/webmcp');
      if (controller.signal.aborted) return;
      await registerSubscriptionTools(modelContext, {
        edit(draft, sub) {
          if (showSubModal || showPaymentModal || showDeleteModal) return false;
          editingSub = sub ?? null;
          subscriptionDraft = draft;
          showSubModal = true;
          return true;
        },
        remove(sub) {
          if (showSubModal || showPaymentModal || showDeleteModal) return false;
          handleRequestDeleteSub(sub, true);
          return true;
        }
      }, controller.signal);
      if (!controller.signal.aborted) agentAccessEnabled = true;
    } catch {
      controller.abort();
      agentRegistration = undefined;
      agentAccessError = 'Could not enable agent access in this tab.';
    } finally {
      agentAccessPending = false;
    }
  }

  // Modal States
  let showSubModal = false;
  let editingSub: Subscription | null = null;
  let subscriptionDraft: SubscriptionDraft | null = null;

  let showPaymentModal = false;
  let editingPayment: PaymentMethod | null = null;

  let showDeleteModal = false;
  let deleteModalTitle = '';
  let deleteModalMsg = '';
  let deleteModalAction: (() => void) | null = null;

  function handleOpenAddSub() {
    editingSub = null;
    showSubModal = true;
  }

  function handleEditSub(sub: Subscription) {
    editingSub = sub;
    showSubModal = true;
  }

  function handleRequestDeleteSub(sub: Subscription, requestedByAgent = false) {
    deleteModalTitle = `Remove ${sub.name}?`;
    deleteModalMsg = requestedByAgent
      ? `An agent requested removal of "${sub.name}" from Subscriptly. This only removes the local record.`
      : `Are you sure you want to delete "${sub.name}" from your active subscriptions list?`;
    deleteModalAction = () => {
      deleteSubscription(sub.id);
      showDeleteModal = false;
    };
    showDeleteModal = true;
  }

  function handleOpenAddPayment() {
    editingPayment = null;
    showPaymentModal = true;
  }

  function handleEditPayment(pm: PaymentMethod) {
    editingPayment = pm;
    showPaymentModal = true;
  }

  function handleRequestDeletePayment(pm: PaymentMethod) {
    deleteModalTitle = `Remove ${pm.nickname}?`;
    deleteModalMsg = `Are you sure you want to remove "${pm.nickname}"? Any subscriptions linked to this payment method will become unassigned.`;
    deleteModalAction = () => {
      deletePaymentMethod(pm.id);
      showDeleteModal = false;
    };
    showDeleteModal = true;
  }

  function handleRequestClearData() {
    deleteModalTitle = 'Clear workspace data?';
    deleteModalMsg = 'This will delete all saved subscriptions, custom payment methods, and reset your workspace. Export a JSON backup first if you want to keep your data.';
    deleteModalAction = () => {
      clearWorkspaceData();
      showDeleteModal = false;
    };
    showDeleteModal = true;
  }
</script>

<div class="flex min-h-screen flex-col">
  <a href="#workspace" class="skip-link">Skip to workspace</a>
  <Header onOpenAdd={handleOpenAddSub} />

  <main id="workspace" tabindex="-1" class="page-shell min-w-0 flex-1 pb-12 pt-9 md:pb-16 md:pt-12">
    {#if $hasDemoData}
      <aside class="mb-8 flex flex-wrap items-center justify-between gap-3 border-l-2 border-[var(--accent)] bg-[var(--wash)] px-4 py-3" aria-label="Demo data">
        <p class="text-sm"><strong>You are looking at demo data.</strong> <span class="muted">Clear it to start with your own subscriptions.</span></p>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-primary" onclick={clearDemoData}>Clear demo data</button>
          <button type="button" class="btn btn-secondary" onclick={handleOpenAddSub}>Add my own</button>
        </div>
      </aside>
    {:else if $subscriptions.length === 0 && $paymentMethods.length === 0}
      <aside class="mb-8 flex flex-wrap items-center justify-between gap-3 border-l-2 border-[var(--accent)] bg-[var(--wash)] px-4 py-3" aria-label="Empty workspace">
        <p class="text-sm"><strong>Your ledger is empty.</strong> <span class="muted">Load sample data to look around, or add your own.</span></p>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-primary" onclick={loadDemoData}>Load demo data</button>
          <button type="button" class="btn btn-secondary" onclick={handleOpenAddSub}>Add my own</button>
        </div>
      </aside>
    {/if}
    {#if $activeTab === 'overview'}
      <OverviewView
        onOpenAdd={handleOpenAddSub}
        onEditSub={handleEditSub}
        onRequestDeleteSub={handleRequestDeleteSub}
      />
    {:else if $activeTab === 'subscriptions'}
      <SubscriptionsView
        onOpenAdd={handleOpenAddSub}
        onEditSub={handleEditSub}
        onRequestDeleteSub={handleRequestDeleteSub}
      />
    {:else if $activeTab === 'calendar'}
      <CalendarView
        onEditSub={handleEditSub}
      />
    {:else if $activeTab === 'payments'}
      <PaymentsView
        onOpenAddPayment={handleOpenAddPayment}
        onEditPayment={handleEditPayment}
        onRequestDeletePayment={handleRequestDeletePayment}
      />
    {:else if $activeTab === 'offers'}
      <OffersView
        onOpenAdd={handleOpenAddSub}
        onEditSub={handleEditSub}
      />
    {:else if $activeTab === 'insights'}
      <InsightsView />
    {:else if $activeTab === 'settings'}
      <SettingsView
        onRequestClearData={handleRequestClearData}
        agentAccessAvailable={typeof modelContext?.registerTool === 'function'}
        {agentAccessEnabled}
        {agentAccessPending}
        {agentAccessError}
        onToggleAgentAccess={toggleAgentAccess}
      />
    {/if}
  </main>

  <footer class="page-shell colophon">
    <span class="font-display text-lg">Subscriptly</span>
    <span class="eyebrow muted">Stored in this browser</span>
  </footer>

  <!-- Global Modals -->
  <SubscriptionModal
    show={showSubModal}
    {editingSub}
    draft={subscriptionDraft}
    onClose={() => { showSubModal = false; editingSub = null; subscriptionDraft = null; }}
  />

  <PaymentModal
    show={showPaymentModal}
    editingPayment={editingPayment}
    onClose={() => { showPaymentModal = false; editingPayment = null; }}
  />

  <DeleteConfirmModal
    show={showDeleteModal}
    title={deleteModalTitle}
    message={deleteModalMsg}
    onConfirm={() => { if (deleteModalAction) deleteModalAction(); }}
    onCancel={() => { showDeleteModal = false; deleteModalAction = null; }}
  />

  <!-- Toast Notification System -->
  <Toast />
</div>

<style>
  .skip-link {
    position: absolute;
    inset: 1rem auto auto 1rem;
    z-index: 40;
    padding: 0.65rem 1rem;
    background: var(--ink);
    color: var(--paper);
    transform: translateY(-200%);
  }

  .skip-link:focus {
    transform: none;
  }

  .colophon {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
    padding-block: 1.25rem 2rem;
    border-top: 1px solid var(--line);
  }
</style>

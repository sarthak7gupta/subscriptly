<script lang="ts">
  import { toast } from '../lib/store';
  import { CheckCircle2, AlertCircle, Info, X } from 'lucide-svelte';
</script>

<div class="notification" class:shown={$toast.show}>
  {#if $toast.show}
    {#if $toast.type === 'success'}
      <CheckCircle2 class="size-5 shrink-0 text-green-800 dark:text-green-300" aria-hidden="true" />
    {:else if $toast.type === 'error'}
      <AlertCircle class="size-5 shrink-0 accent" aria-hidden="true" />
    {:else}
      <Info class="size-5 shrink-0 accent" aria-hidden="true" />
    {/if}
  {/if}
  <p role="status" class="text-sm font-medium">
    {$toast.show ? $toast.message : ''}
  </p>
  {#if $toast.show}
    <button
      type="button"
      aria-label="Close notification"
      class="icon-button shrink-0"
      onclick={() => toast.update(t => ({ ...t, show: false }))}
    >
      <X class="size-4" />
    </button>
  {/if}
</div>

<style>
  .notification {
    position: fixed;
    z-index: 50;
    inset-inline-end: 1rem;
    inset-block-end: max(1rem, env(safe-area-inset-bottom));
    max-width: min(26rem, calc(100% - 2rem));
  }

  .shown {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.5rem 0.75rem 0.5rem 1rem;
    color: var(--ink);
    background: var(--sheet);
    border: 1px solid var(--line);
    border-inline-start: 3px solid var(--accent);
    box-shadow: 3px 3px 0 var(--wash);
  }
</style>

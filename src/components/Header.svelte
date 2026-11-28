<script lang="ts">
  import { activeTab, searchQuery, currency, theme, triggerCSVExport, type NavTab } from '../lib/store';
  import type { Currency } from '../lib/types';
  import { ArrowDownToLine, Moon, Plus, Search, Sun } from 'lucide-svelte';

  export let onOpenAdd: () => void;

  const pages: { id: NavTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'subscriptions', label: 'Subscriptions' },
    { id: 'calendar', label: 'Calendar' },
    { id: 'payments', label: 'Payments' },
    { id: 'offers', label: 'Offers' },
    { id: 'insights', label: 'Insights' },
    { id: 'settings', label: 'Settings' }
  ];
  const currencies: Currency[] = ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'JPY', 'SGD'];

  function toggleTheme() {
    const dark = document.documentElement.classList.toggle('dark');
    theme.set(dark ? 'dark' : 'light');
  }

  function handleSearchInput(event: Event) {
    searchQuery.set((event.target as HTMLInputElement).value);
    activeTab.set('subscriptions');
  }
</script>

<header class="page-shell masthead">
  <div class="masthead-line">
    <button type="button" class="wordmark" onclick={() => activeTab.set('overview')} aria-label="Subscriptly overview">
      <span class="wordmark-sign" aria-hidden="true">S</span>
      <span>Subscriptly</span>
    </button>

    <div class="masthead-tools">
      <label class="masthead-search">
        <Search size={15} aria-hidden="true" />
        <span class="sr-only">Search subscriptions</span>
        <input type="search" placeholder="Find a subscription" value={$searchQuery} oninput={handleSearchInput} />
      </label>

      <select
        class="select currency-picker"
        value={$currency}
        onchange={(event) => currency.set((event.target as HTMLSelectElement).value as Currency)}
        aria-label="Currency"
      >
        {#each currencies as denomination (denomination)}
          <option value={denomination}>{denomination}</option>
        {/each}
      </select>

      <button type="button" class="icon-button theme-toggle" onclick={toggleTheme} aria-label="Toggle theme" title="Toggle theme">
        <Moon size={16} class="dark:hidden" />
        <Sun size={16} class="hidden dark:block" />
      </button>
      <button type="button" class="icon-button" onclick={triggerCSVExport} aria-label="Export CSV" title="Export CSV">
        <ArrowDownToLine size={16} />
      </button>

      {#if $activeTab !== 'overview'}
        <button type="button" class="btn btn-primary quick-add" onclick={onOpenAdd} aria-label="Add subscription">
          <Plus size={16} /><span>Add</span>
        </button>
      {/if}
    </div>
  </div>

  <nav class="masthead-nav" aria-label="Workspace">
    {#each pages as page (page.id)}
      <button
        type="button"
        class="nav-item"
        aria-current={$activeTab === page.id ? 'page' : undefined}
        onclick={() => activeTab.set(page.id)}
      >
        {page.label}
      </button>
    {/each}
  </nav>
</header>

<style>
  .masthead {
    padding-block-start: 1.35rem;
  }

  .masthead-line, .masthead-tools, .wordmark, .masthead-search {
    display: flex;
    align-items: center;
  }

  .masthead-line {
    justify-content: space-between;
    flex-wrap: wrap;
    column-gap: 1rem;
    row-gap: 0.7rem;
    padding-block-end: 1rem;
    border-bottom: 1px solid var(--line);
  }

  .wordmark {
    gap: 0.6rem;
    font: 500 1.25rem / 1 var(--font-display);
    min-height: 2.625rem;
  }

  .wordmark-sign {
    display: grid;
    place-items: center;
    width: 1.9rem;
    aspect-ratio: 1;
    border: 1px solid var(--accent);
    color: var(--accent);
    font-style: italic;
    font-size: 1.3rem;
    transform: rotate(-7deg);
  }

  .masthead-tools {
    gap: 0.2rem;
    min-width: 0;
  }

  .masthead-search {
    flex: 1;
    gap: 0.5rem;
    min-width: 0;
    margin-inline-end: 0.4rem;
    padding-inline: 0.6rem;
    border-bottom: 1px solid var(--rule);
    color: var(--muted);
  }

  .masthead-search :global(svg) {
    flex-shrink: 0;
  }

  .masthead-search input {
    min-width: 0;
    width: 11.5rem;
    min-height: 2.4rem;
    background: transparent;
    color: var(--ink);
    font-size: 0.875rem;
  }

  .currency-picker {
    width: 4.05rem;
    min-height: 2.2rem;
    margin-inline-end: 0.2rem;
    background-color: transparent;
    border-color: var(--line);
    font: 500 0.75rem var(--font-mono);
    font-kerning: none;
  }

  .masthead-nav {
    display: flex;
    flex-wrap: wrap;
    column-gap: clamp(0.85rem, 2.7vw, 2rem);
    border-bottom: 1px solid var(--line);
  }

  .nav-item {
    position: relative;
    padding-block: 0.7rem;
    min-height: 2.7rem;
    color: var(--muted);
    font-size: 0.875rem;
    white-space: nowrap;
  }

  .nav-item:hover, .nav-item[aria-current='page'] {
    color: var(--accent);
  }

  .nav-item[aria-current='page'] {
    box-shadow: inset 0 -2px var(--accent);
    font-weight: 650;
  }

  @media (max-width: 650px) {
    .masthead {
      padding-block-start: 0.65rem;
    }

    .masthead-tools {
      width: 100%;
    }

    .masthead-search input {
      width: 100%;
    }

    .masthead-nav {
      column-gap: 1rem;
    }

    .masthead-line {
      padding-block-end: 0.65rem;
    }
  }

  @media (max-width: 390px) {
    .quick-add {
      width: 2.625rem;
      padding-inline: 0;
    }

    .quick-add span {
      display: none;
    }
  }
</style>

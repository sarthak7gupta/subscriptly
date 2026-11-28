# Subscriptly — Architecture & SWE Interview Guide

## 1. The Elevator Pitch (30-Second Summary)
Subscriptly is a privacy-first recurring subscription command center and spend analytics application. It eliminates surprise renewals, tracks promotional discount expirations, and maps recurring liabilities across payment methods—with **zero cloud tracking, zero bank logins, and zero external data exposure**. Built with Vanilla JavaScript, Alpine.js, and Tailwind CSS, it leverages browser `localStorage` and native Web APIs to provide instant, reactive financial insights with complete client-side data sovereignty.

---

## 2. Tech Stack & Architecture

```
┌────────────────────────────────────────────────────────┐
│                   UI Layer (Tailwind CSS)              │
│   - Responsive Grid, Dark/Light Mode, Dashboard Cards  │
│   - Renewal Calendar, Spend Charts, Quick Action Modals│
└───────────────────────────▲────────────────────────────┘
                            │ Two-Way Data Binding
┌───────────────────────────▼────────────────────────────┐
│          Reactivity & State Engine (Alpine.js)         │
│   - Reactive Stores (Subscriptions, Payment Methods)   │
│   - Real-time Cadence Normalizer (Monthly / Annual)    │
│   - Filter, Search, and Category Aggregators           │
└───────────────────────────▲────────────────────────────┘
                            │ Serialization / Events
┌───────────────────────────▼────────────────────────────┐
│              Client Storage & Web APIs                 │
│   - localStorage Persistence with Schema Migration     │
│   - Intl.NumberFormat & Intl.DateTimeFormat            │
│   - JSON Export/Import with Schema Validation          │
└────────────────────────────────────────────────────────┘
```

- **Frontend:** Vanilla JavaScript (ES6+), Alpine.js, Tailwind CSS.
- **Persistence:** Browser `localStorage`, Web Storage API.
- **Hosting:** Vercel (Static edge distribution).
- **Core Principles:** 100% Client-Side, Zero Telemetry, Zero Backend Overhead.

---

## 3. Core Features & Capabilities

1. **Upcoming Renewal Timeline:**
   - Visual calendar and countdown cards alerting users to renewals in the next 7, 14, and 30 days.
2. **Promotional & Trial Expiration Tracker:**
   - Dedicated tracking for intro pricing (e.g., "$1 for first 3 months"), trial auto-conversions, and coupon expirations.
   - Computes future price jumps so users can cancel before higher regular rates hit.
3. **Cadence Normalization Engine:**
   - Normalizes disparate billing cadences (Weekly, Monthly, Quarterly, Semi-Annual, Annual) into unified monthly and annual run rates.
4. **Payment Method Allocation & Card Liabilities:**
   - Associates each subscription with a virtual or physical card (e.g., "Apple Card", "Chase Sapphire").
   - Aggregates total monthly liability per payment method to monitor credit utilization.
5. **Spend Breakdown & Category Analytics:**
   - Interactive charts segmenting spend by category (Streaming, Cloud/DevOps, Utilities, Gym/Health, SaaS).
6. **Data Sovereignty & Portability:**
   - Complete JSON backup export and import with versioned schema validation.

---

## 4. Key Engineering Decisions & Deep Dives (Interview Talking Points)

### Deep Dive 1: Why Vanilla JS + Alpine.js over a Heavy SPA Framework (React/Next.js)
- **Problem:** Many personal finance tools are bloated, take seconds to load, and require backend servers that store sensitive financial habits.
- **Engineering Trade-off:**
  - For a focused, client-side utility, a heavy React bundle (with virtual DOM reconciliation and hydration overhead) adds unnecessary latency and runtime memory footprint.
  - Chosen Alpine.js + Tailwind CSS delivers reactive declarative UI directly in the markup with an ultralight bundle (<15 KB total footprint).
  - Yields instantaneous First Contentful Paint (FCP) and near-zero Largest Contentful Paint (LCP) while maintaining reactive state updates.

### Deep Dive 2: Cadence Normalization & Floating-Point Precision
- **Problem:** Calculating normalized monthly spend from annual, quarterly, or weekly billing cycles can suffer from IEEE 754 floating-point inaccuracies and calendar variations (leap years, 28-31 day months).
- **Engineering Solution:**
  - Implemented exact multiplication ratios based on annual baselines:
    - Weekly to Monthly: $\text{Amount} \times 52 / 12$
    - Quarterly to Monthly: $\text{Amount} / 3$
    - Semi-Annual to Monthly: $\text{Amount} / 6$
    - Annual to Monthly: $\text{Amount} / 12$
  - Handled currency values internally in integer cents (`Math.round(amount * 100)`) before formatting with `Intl.NumberFormat` to prevent floating-point rounding errors.

---

## 5. Core Architectural God Nodes (from Graphify Analysis)

- `app.js`: Main application store orchestrating Alpine.js state, subscription CRUD operations, and calculations.
- `normalize`: Cadence translation logic converting mixed recurring frequencies to standard monthly equivalents.
- `_deleteIfExpired`: Auto-pruning helper for one-time coupon codes and transient promo alerts.
- `sync` / `localStorage`: Persistence layer wrapping read/write operations with JSON parsing guards and fallback migrations.

---

## 6. Top SWE Interview Questions & Sample Answers

**Q1: How do you handle schema migrations in `localStorage` when adding new subscription fields?**
> *"Since `localStorage` contains untyped JSON strings, we implement a versioned migration runner. Every saved payload includes a `schema_version`. On app initialization, the data passes through a migration pipeline: if the user's data is `v1` and the current schema is `v2` (e.g., when adding the `paymentMethod` field), the migration function iterates through existing records, injects default values, and rewrites the updated JSON before Alpine initializes."*

**Q2: What are the security benefits of zero-cloud architecture for financial trackers?**
> *"Traditional apps require linking Plaid or storing subscription data in cloud databases, creating significant data breach and credential liability. By keeping all data exclusively in browser `localStorage`, zero credentials or financial telemetry ever leave the user's device. Cross-Origin security policies guarantee that no other website can access Subscriptly's storage origin."*

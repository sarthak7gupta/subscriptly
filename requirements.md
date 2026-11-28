# Subscriptly — Product Requirements Document (PRD)

**Document status:** Draft  
**Product:** Subscriptly — Subscription HQ  
**Document type:** Product requirements and roadmap  
**Last updated:** October 28, 2026

## 1. Executive Summary

Subscriptly is a personal subscription-management web application that helps users understand, organize, and optimize recurring expenses across streaming services, software, productivity tools, memberships, utilities, and other recurring payments.

The core product proposition is simple: **know what you pay, when you will pay it, which payment method will be charged, and when a promotional price ends.**

Unlike basic subscription trackers that focus primarily on recurring amounts and renewal dates, Subscriptly should place special emphasis on introductory pricing, free trials, coupons, promotional expiration dates, payment-card allocation, and the true long-term cost of each subscription.

The product should combine the convenience of a personal finance dashboard with the practical functionality of a subscription lifecycle manager.

### Product vision

Become the user's single source of truth for every recurring subscription and its financial commitments.

### Product goals

1. Give users a complete view of monthly and annual subscription spending.
2. Prevent unexpected renewals and charges after free trials or promotional periods.
3. Track multiple credit and debit cards and identify which subscriptions use each card.
4. Help users discover savings through coupons, discounts, billing changes, and unused subscriptions.
5. Make subscription management fast, intuitive, private, and reliable.
6. Establish a foundation for future integrations, reminders, and intelligent recommendations.

## 2. Problem Statement

Consumers frequently accumulate subscriptions across many providers, often with different billing cycles, pricing tiers, payment methods, and promotional terms.

Common problems include:

- Forgetting about free trials that convert into paid subscriptions.
- Losing track of introductory discounts and the date the regular price begins.
- Paying for subscriptions that are rarely used.
- Being unaware of annual renewals because the monthly equivalent appears inexpensive.
- Forgetting which card is associated with each merchant.
- Missing opportunities to use coupons or switch to a cheaper billing plan.
- Underestimating total recurring expenses across services.
- Having no single place to store subscription details, cancellation instructions, and renewal information.

Subscriptly addresses these problems through a consolidated subscription inventory, cost analytics, promotion tracking, payment-method management, and renewal planning.

## 3. Target Users

### Primary personas

**Persona A — Subscription-heavy consumer**

- Pays for streaming, music, cloud storage, shopping memberships, and productivity applications.
- Wants to know total recurring expenditure.
- Needs a quick way to find forgotten or redundant subscriptions.

**Persona B — Deal-conscious user**

- Frequently signs up for free trials, introductory offers, coupons, and promotional plans.
- Wants to know exactly when a discount expires.
- Wants to compare the promotional cost with the regular price.

**Persona C — Multiple-card user**

- Uses different credit or debit cards for different merchants.
- Wants to track recurring charges by card.
- Needs visibility into subscriptions attached to an expiring or replaced card.

**Persona D — Power user**

- Manages many personal and household subscriptions.
- Wants detailed filtering, spending trends, export capabilities, and structured records.
- May eventually want automated reminders, account synchronization, and shared household views.

### Initial platform assumptions

- The initial product is a responsive web application.
- The initial experience prioritizes individual users.
- Users can manually enter and manage subscriptions.
- Data persistence, privacy, and synchronization capabilities must be clearly communicated.
- Banking integrations and automatic transaction detection are future capabilities, not assumed features.

## 4. Product Scope

### In scope for the initial product

- Subscription creation, editing, viewing, and deletion.
- Recurring billing frequency and cost calculations.
- Free trials and introductory pricing.
- Coupon and promotional-code tracking.
- Promotion expiration and regular-price tracking.
- Multiple payment-method records.
- Subscription-to-payment-method allocation.
- Renewal calendar and upcoming payment visibility.
- Spending analytics and cost breakdowns.
- Search, filtering, sorting, and categorization.
- Data export and backup/restore.
- Responsive layout and accessible interaction patterns.

### Future scope

- Browser and email-based subscription discovery.
- Bank transaction integrations.
- Automated renewal reminders and notifications.
- AI-powered savings recommendations.
- Coupon discovery and validation.
- Cancellation workflows and provider-specific cancellation guidance.
- Household sharing and collaborative management.
- Cloud synchronization and cross-device access.
- Native mobile applications.
- Subscription usage tracking and value assessments.

## 5. Functional Requirements

Priority definitions:

- **P0 — Essential:** required for a usable core product.
- **P1 — Important:** substantially improves usability or value.
- **P2 — Future:** planned enhancement or advanced capability.

### 5.1 Dashboard and overview

**Objective:** Give users an immediate understanding of their subscription portfolio.

Requirements:

- **FR-001 (P0):** Display the total number of active subscriptions.
- **FR-002 (P0):** Display normalized monthly subscription spending.
- **FR-003 (P0):** Display normalized annual subscription spending.
- **FR-004 (P0):** Display upcoming renewals and their expected costs.
- **FR-005 (P0):** Highlight subscriptions approaching the end of a free trial or discount.
- **FR-006 (P1):** Show the distribution of spending by category.
- **FR-007 (P1):** Show spending by payment method.
- **FR-008 (P1):** Show estimated savings from current promotions.
- **FR-009 (P1):** Show alerts for unusually expensive or soon-to-renew subscriptions.
- **FR-010 (P1):** Provide quick actions to add a subscription, edit an entry, and review upcoming charges.

Acceptance criteria:

- Dashboard totals update when a subscription is created, edited, or deleted.
- Upcoming charges use the next applicable billing date.
- Introductory prices are reflected in current costs when their validity is active.
- The interface distinguishes actual scheduled charges from normalized spending estimates.

### 5.2 Subscription management

**Objective:** Maintain a complete, accurate inventory of recurring commitments.

Requirements:

- **FR-011 (P0):** Create, view, edit, and delete subscription records.
- **FR-012 (P0):** Store the subscription name and provider.
- **FR-013 (P0):** Store category, plan name, and optional notes.
- **FR-014 (P0):** Support monthly, annual, weekly, quarterly, and other configurable billing intervals.
- **FR-015 (P0):** Store the billing amount and currency.
- **FR-016 (P0):** Store the next billing date.
- **FR-017 (P0):** Support subscription statuses such as trial, active, paused, cancellation scheduled, and cancelled.
- **FR-018 (P0):** Associate a subscription with a payment method when known.
- **FR-019 (P1):** Store the provider's website and cancellation instructions.
- **FR-020 (P1):** Support custom categories and tags.
- **FR-021 (P1):** Allow sorting by cost, next renewal, provider, and category.
- **FR-022 (P1):** Support search across subscription names and metadata.
- **FR-023 (P1):** Support an archived state for historical records without affecting active spending totals.

Acceptance criteria:

- Required fields are validated before a record can be saved.
- Editing a record updates dependent dashboard and analytics calculations.
- Cancelled subscriptions are excluded from projected future recurring costs after their effective cancellation date.
- Deleting a record requires a confirmation step.
- Paused subscriptions can be represented without being treated as guaranteed active charges.

### 5.3 Free trials and introductory pricing

**Objective:** Prevent users from being surprised when promotional periods end.

Requirements:

- **FR-024 (P0):** Support free trials with a start date and end date.
- **FR-025 (P0):** Record the price charged after the free trial.
- **FR-026 (P0):** Support introductory pricing for a defined duration.
- **FR-027 (P0):** Record the introductory amount and regular amount separately.
- **FR-028 (P0):** Calculate the date when regular pricing begins.
- **FR-029 (P0):** Highlight upcoming trial conversions and price increases.
- **FR-030 (P1):** Display the estimated savings from a promotion relative to the regular price.
- **FR-031 (P1):** Support promotions that apply for a specified number of billing cycles.
- **FR-032 (P1):** Allow the user to record whether cancellation is required to avoid a charge.
- **FR-033 (P1):** Display both the current promotional charge and the next expected regular charge.

Acceptance criteria:

- A free trial displays a zero current charge where appropriate and clearly identifies the next potential paid charge.
- An introductory price stops being applied after its configured validity period.
- The next expected charge reflects the price applicable on the billing date.
- A promotion with an unknown end date is not assumed to expire on an invented date.
- Trial and promotion status is derived from the configured dates and payment terms.

### 5.4 Coupons and discounts

**Objective:** Track discounts and provide a clear view of their financial impact.

Requirements:

- **FR-034 (P0):** Store a coupon or promotional code against a subscription.
- **FR-035 (P0):** Support percentage-based and fixed-amount discounts.
- **FR-036 (P0):** Store discount start and end dates where applicable.
- **FR-037 (P0):** Store eligibility notes and redemption instructions.
- **FR-038 (P1):** Support one-time discounts and recurring discounts.
- **FR-039 (P1):** Display the original price, discounted price, and savings.
- **FR-040 (P1):** Flag discounts that are expiring or may no longer be valid.
- **FR-041 (P2):** Integrate with external coupon sources to discover potential discounts.
- **FR-042 (P2):** Validate coupon availability and terms against supported provider sources.

Acceptance criteria:

- Discount calculations handle percentage and fixed-amount coupons correctly.
- Discounts cannot reduce a charge below zero unless the provider's pricing rules explicitly permit a credit.
- Coupon codes are treated as user-entered information unless verified by an integration.
- The interface distinguishes an entered coupon from a verified, currently redeemable offer.
- Expired promotions no longer affect projected costs.

### 5.5 Payment methods and card allocation

**Objective:** Track which payment instrument is associated with each recurring charge.

Requirements:

- **FR-043 (P0):** Allow users to create multiple payment-method records.
- **FR-044 (P0):** Support labels such as Credit Card 1, Credit Card 2, Credit Card 3, debit card, bank account, and other payment methods.
- **FR-045 (P0):** Store a user-defined nickname and payment-method type.
- **FR-046 (P0):** Associate each subscription with a payment method.
- **FR-047 (P0):** Display subscription counts and recurring spending by payment method.
- **FR-048 (P1):** Allow users to record card expiry month and year.
- **FR-049 (P1):** Highlight subscriptions associated with an expiring or replaced card.
- **FR-050 (P1):** Support changing the payment method for multiple subscriptions.
- **FR-051 (P1):** Identify subscriptions whose payment method is unknown.
- **FR-052 (P2):** Integrate with supported financial-data providers to detect payment methods and recurring transactions.

Acceptance criteria:

- Users can maintain any reasonable number of payment-method records.
- Every payment-method association is editable.
- Unassigned subscriptions are visible in the interface.
- Card-expiry alerts are advisory and do not imply that a merchant will necessarily reject a payment.

Security requirement:

**Subscriptly must not store full card numbers, CVVs, PINs, or banking passwords.** Payment methods should be represented by nicknames, card type, and optionally the last four digits if the user chooses to record them. Any future financial integration must use an appropriately authorized provider.

### 5.6 Renewal calendar and notifications

**Objective:** Help users anticipate upcoming payments and take action before they occur.

Requirements:

- **FR-053 (P0):** Display upcoming renewal dates in a calendar or chronological list.
- **FR-054 (P0):** Show the subscription name, expected amount, and payment method for each renewal where known.
- **FR-055 (P0):** Show trial endings and promotional price changes alongside regular renewals.
- **FR-056 (P1):** Allow users to configure preferred reminder lead times.
- **FR-057 (P1):** Provide in-app alerts for upcoming renewals and trial conversions.
- **FR-058 (P1):** Allow users to dismiss or mark alerts as handled.
- **FR-059 (P2):** Send email, push, or calendar notifications.
- **FR-060 (P2):** Support recurring reminder schedules and notification preferences.

Acceptance criteria:

- Upcoming events are sorted by date.
- A trial-conversion event is distinguishable from a normal renewal.
- Alerts use the user's configured reminder preferences.
- External notifications require a functioning delivery mechanism and appropriate permissions; the interface must not claim to have sent a notification if it has not.

### 5.7 Spending analytics and savings

**Objective:** Help users understand and optimize recurring expenditure.

Requirements:

- **FR-061 (P0):** Calculate normalized monthly and annual costs.
- **FR-062 (P0):** Show active spending by category.
- **FR-063 (P1):** Compare current promotional costs with regular prices.
- **FR-064 (P1):** Estimate savings from annual versus monthly billing when both prices are known.
- **FR-065 (P1):** Identify high-cost subscriptions and overlapping categories.
- **FR-066 (P1):** Show projected recurring expenditure over a selected period.
- **FR-067 (P1):** Support filtering analytics by date, category, and payment method.
- **FR-068 (P2):** Provide recommendations based on usage, redundancy, and price changes.
- **FR-069 (P2):** Show historical trends using recorded subscription and price changes.

Acceptance criteria:

- Normalized costs are calculated consistently across billing intervals.
- Estimated savings are labeled as estimates and do not imply that a user has actually saved money.
- Recommendations explain their rationale.
- Unknown values are excluded from calculations where necessary rather than silently treated as zero.

### 5.8 Data import, export, and recovery

**Objective:** Make user-owned data portable and recoverable.

Requirements:

- **FR-070 (P0):** Export subscription data to CSV.
- **FR-071 (P0):** Export a structured backup in JSON.
- **FR-072 (P0):** Import a valid backup from JSON.
- **FR-073 (P0):** Validate imported data before applying changes.
- **FR-074 (P1):** Provide a clear restore preview and confirmation.
- **FR-075 (P1):** Detect malformed records and report import errors.
- **FR-076 (P1):** Document the current data-storage and backup limitations.

Acceptance criteria:

- CSV exports can be opened in common spreadsheet tools.
- JSON backups preserve supported subscription, promotion, and payment-method fields.
- Invalid imports do not silently corrupt existing data.
- Restoring a backup clearly explains whether it will replace or merge current data.

## 6. Core Data Model

The following is a logical model. It does not prescribe a specific database implementation.

### 6.1 Subscription

| Field | Type | Required |
|---|---|---|
| id | Unique identifier | Yes |
| name | String | Yes |
| provider | String | No |
| category | String or category ID | Yes |
| plan_name | String | No |
| status | Enum | Yes |
| billing_amount | Decimal | Yes |
| currency | ISO currency code | Yes |
| billing_interval | Enum or interval configuration | Yes |
| next_billing_date | Date | Conditional |
| payment_method_id | Foreign key | No |
| trial_start_date | Date | No |
| trial_end_date | Date | No |
| introductory_price | Decimal | No |
| regular_price | Decimal | No |
| promotion_end_date | Date | No |
| coupon_code | String | No |
| website_url | URL | No |
| notes | String | No |
| created_at | Timestamp | Yes |
| updated_at | Timestamp | Yes |

### 6.2 Payment Method

| Field | Type | Required |
|---|---|---|
| id | Unique identifier | Yes |
| nickname | String | Yes |
| payment_type | Enum | Yes |
| card_brand | String | No |
| last_four_digits | Four-digit string | No |
| expiry_month | Integer | No |
| expiry_year | Integer | No |
| notes | String | No |
| status | Enum | Yes |

### 6.3 Promotion

| Field | Type | Required |
|---|---|---|
| id | Unique identifier | Yes |
| subscription_id | Foreign key | Yes |
| promotion_type | Enum | Yes |
| code | String | No |
| discount_value | Decimal | Conditional |
| discount_unit | Percentage or currency | Conditional |
| start_date | Date | No |
| end_date | Date | No |
| duration_cycles | Integer | No |
| verification_status | Enum | Yes |
| terms | String | No |

### 6.4 Renewal Event

| Field | Type | Required |
|---|---|---|
| id | Unique identifier | Yes |
| subscription_id | Foreign key | Yes |
| event_type | Enum | Yes |
| event_date | Date | Yes |
| expected_amount | Decimal | No |
| currency | ISO currency code | Yes |
| reminder_status | Enum | Yes |

Renewal events may be derived from subscription data initially. A dedicated persisted event model becomes useful when reminders, notification history, and auditability are introduced.

## 7. Business Rules and Calculations

### 7.1 Billing normalization

For a subscription with a known recurring price:

- Monthly billing: monthly equivalent = recurring price.
- Quarterly billing: monthly equivalent = recurring price / 3.
- Annual billing: monthly equivalent = recurring price / 12.
- Weekly billing: monthly equivalent = recurring price × 52 / 12.

For custom intervals, calculate using the actual configured interval. Do not assume all providers bill according to a standard interval.

Annualized spending for monthly billing is generally the monthly equivalent × 12. For weekly billing, annualized spending is the recurring price × 52.

These are planning estimates, not a promise that the same price will remain in effect for an entire year.

### 7.2 Promotional pricing

The applicable price for a given billing date should be determined by:

1. Whether the subscription is active on that date.
2. Whether a free trial is still in effect.
3. Whether a valid introductory price applies.
4. Whether an eligible coupon or discount applies.
5. Whether the regular price applies.

Promotional rules must be applied in the provider's actual order of operations where known. The product must not assume that multiple discounts can always be stacked.

### 7.3 Savings calculations

For a fixed price and a percentage discount:

- Percentage discount amount = original price × discount percentage.
- Discounted price = original price − discount amount.
- Fixed discount amount = configured discount value.
- Discounted price = max(0, original price − fixed discount), unless provider rules explicitly permit credits.

For annual-versus-monthly comparison:

- Annual-plan savings = (monthly price × 12) − annual price.
- Savings percentage = annual-plan savings / (monthly price × 12) × 100.

Only show a comparison when the compared plans are sufficiently equivalent and both prices are known.

### 7.4 Currency handling

- Store a currency for each subscription.
- Do not add amounts in different currencies without conversion.
- If multi-currency conversion is introduced, display the exchange-rate source and conversion date.
- Keep original amounts available even when showing a converted estimate.

### 7.5 Dates and time zones

- Store date-only billing terms as dates when a time of day is not meaningful.
- Use the user's configured time zone for reminders and calendar presentation.
- Handle month-end billing dates explicitly.
- Avoid duplicate renewal events after editing or restoring subscription data.

## 8. UX and Design Requirements

### Design principles

1. **At-a-glance clarity:** Users should quickly understand how much they spend and what is due next.
2. **Promotion transparency:** Free trials and price increases must be easy to distinguish from normal renewals.
3. **Low-friction data entry:** Common subscription creation should require minimal effort.
4. **Actionable information:** Every important alert should explain what is happening and what the user can do.
5. **Consistent terminology:** Use clear labels such as “Current price,” “Next charge,” “Regular price,” and “Trial ends.”
6. **Responsive design:** Support desktop, tablet, and mobile browsers.
7. **Accessible controls:** Support keyboard navigation, readable contrast, and meaningful labels.
8. **Honest state:** Clearly distinguish manually entered data, calculated estimates, and verified external information.

### Primary navigation

Recommended navigation structure:

- Dashboard
- Subscriptions
- Calendar
- Coupons & Deals
- Payment Methods
- Insights
- Settings

The interface should emphasize the most frequently used actions without overwhelming new users.

### Key user journeys

**Journey A — Add a new subscription**

1. Select “Add subscription.”
2. Enter the provider, plan, price, billing interval, and next billing date.
3. Optionally configure a free trial, introductory price, coupon, and payment method.
4. Review the calculated next charge and normalized cost.
5. Save the subscription.
6. See the updated dashboard and renewal schedule.

**Journey B — Track a free trial**

1. Add a subscription with a trial end date.
2. Record the expected price after the trial.
3. View the trial ending in the dashboard and calendar.
4. Receive a reminder when the notification capability is enabled.
5. Mark the reminder as handled or follow the provider's cancellation instructions.

**Journey C — Identify subscriptions on a specific card**

1. Open Payment Methods.
2. Select a payment method.
3. Review its linked subscriptions and estimated recurring spend.
4. Identify subscriptions that need to be moved to another card.
5. Update the affected subscription records.

**Journey D — Find potential savings**

1. Open Insights.
2. Review subscriptions with high costs, expiring discounts, or cheaper known billing alternatives.
3. Compare the available prices and terms.
4. Decide whether to change the plan or cancel through the provider.
5. Update the subscription record to reflect the decision.

## 9. Non-Functional Requirements

### Performance

- Common navigation and filtering should feel responsive on modern devices.
- Dashboard calculations should remain efficient as the user's subscription list grows.
- Long lists should support practical search, filtering, or pagination where needed.

### Reliability

- Validate data before saving or importing it.
- Prevent accidental data loss during destructive operations.
- Ensure backup and restore operations are predictable.
- Handle malformed dates, missing prices, and invalid discount values safely.

### Security and privacy

- Collect only the information needed to manage subscriptions.
- Never request full payment-card credentials or banking passwords.
- If authentication and cloud storage are introduced, implement secure authentication, authorization, and protected data transmission.
- Avoid sending subscription details to third parties without explicit user consent.
- Document data retention, deletion, and export policies.
- Keep financial integration tokens out of client-side application code.

### Accessibility

- Target WCAG 2.2 AA where practical.
- Provide keyboard access for forms, menus, dialogs, and navigation.
- Use visible focus indicators and accessible validation messages.
- Do not communicate trial or renewal status using color alone.

### Compatibility

- Support current major desktop and mobile browsers.
- Maintain usable layouts on narrow mobile screens.
- Ensure currency, date, and number formatting are locale-aware.

## 10. Competitive Positioning

The product should be evaluated against subscription-management and personal-finance alternatives, including:

- **TrackMySubs:** subscription inventory and renewal tracking.
- **Subby:** subscription tracking and recurring-cost visibility.
- **Rocket Money:** broader personal-finance capabilities and subscription-related services.

These products represent different approaches to subscription management. Their current feature sets, regional availability, pricing, and integration support should be verified through a dedicated competitive review before finalizing market claims.

### Proposed differentiation

| Capability | Product requirement |
|---|---|
| Subscription inventory | Fast, searchable, editable subscription records |
| True recurring cost | Monthly and annual normalization across billing intervals |
| Introductory offers | Separate trial, introductory, and regular pricing |
| Coupon tracking | Codes, discount types, validity dates, and estimated savings |
| Payment-card allocation | Many payment methods, with spend and subscription counts per method |
| Renewal visibility | Calendar, upcoming charges, trial conversions, and price changes |
| Cost optimization | Annual-plan comparisons and transparent savings estimates |
| Data ownership | User-controlled export and backup |
| Trust | Clear distinction between recorded information and verified information |

The strategic objective is not to replicate every capability of a broader financial application. It is to provide a more focused, transparent, and effective experience for managing subscription lifecycles and promotional pricing.

## 11. Success Metrics

### Activation

- Percentage of new users who create at least three subscription records.
- Time taken to add the first subscription.
- Percentage of users who configure a billing date or payment method.

### Engagement

- Weekly and monthly active users.
- Number of subscriptions managed per active user.
- Frequency of calendar, insights, and payment-method usage.

### Value delivered

- Percentage of subscriptions with known next billing dates.
- Percentage of trials with a recorded conversion date.
- Number of users who identify a price increase or expiring promotion.
- Estimated annual savings identified by the product.

### Reliability and trust

- Subscription data loss incidents.
- Backup and restore success rate.
- Incorrect renewal calculations.
- Reminder delivery success rate after notifications launch.
- User-reported discrepancies between recorded and actual charges.

### Initial target-setting

Baseline metrics should be measured after launch. Numerical success thresholds should be agreed upon after collecting initial usage data rather than being treated as validated market benchmarks.

## 12. Release Plan

### Phase 1 — Core subscription management

- Subscription CRUD.
- Categories and search.
- Billing intervals and normalized costs.
- Multiple payment-method records.
- Introductory pricing and free-trial fields.
- Coupon tracking.
- Dashboard and upcoming renewal list.
- CSV export and JSON backup/restore.
- Responsive design and basic accessibility.

**Exit criteria:** Users can maintain a complete subscription inventory, view costs, track promotions, and export their data.

### Phase 2 — Proactive management

- In-app reminder system.
- Trial and discount expiration alerts.
- Improved calendar.
- More detailed spending insights.
- Bulk editing and improved import validation.
- Card-expiry warnings.
- Historical price tracking.

**Exit criteria:** Users can reliably anticipate known future charges and take action before promotional periods expire.

### Phase 3 — Automation and integrations

- Cloud synchronization and authentication.
- Email or push reminders.
- Optional calendar integration.
- Subscription discovery from authorized financial data.
- Merchant and coupon integrations.
- Smart recommendations and cancellation guidance.

**Exit criteria:** Integrations are permissioned, secure, observable, and demonstrably reduce manual work without compromising user trust.

## 13. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Users enter inaccurate billing data | Validate fields and make edits easy |
| Promotions have complex terms | Allow notes and avoid unsupported automatic assumptions |
| Coupon information becomes stale | Display verification status and last-checked date |
| Users mistake estimates for actual charges | Label estimates clearly |
| Users lose locally stored data | Make backup and restore prominent; evaluate secure cloud sync |
| Payment details create security exposure | Do not store full card numbers or security codes |
| Notifications fail or are unavailable | Distinguish configured reminders from successfully delivered notifications |
| Competitive feature claims become outdated | Revalidate competitor features, pricing, and regional support regularly |
| Subscription records contain multiple currencies | Keep original currencies and convert only with explicit rate information |

## 14. Open Product Decisions

The following decisions should be resolved before expanding the product beyond its current manual-management workflow:

1. Should the product remain local-first, or introduce accounts and cloud synchronization?
2. Which currencies and locales should be supported at launch?
3. Should notification delivery be available through email, browser push, calendar integration, or a combination?
4. Should coupon discovery be manual, crowdsourced, or sourced from commercial APIs?
5. Which financial-data providers are available in the target markets and what permissions do they require?
6. Should household sharing be part of the core product or a separate tier?
7. Should paid features be monetized through a subscription, a one-time payment, or another model?
8. What level of verification is required before labeling a coupon or price as current?
9. Should cancellation be handled through guided instructions or direct provider integrations?
10. What backup and recovery guarantees should be offered?

## 15. Current Product Baseline and Scope Caveat

The initial Subscriptly web app has been designed around subscription CRUD, recurring-cost views, promotional pricing fields, payment-method allocation, upcoming renewals, insights, CSV export, and JSON backup/restore.

The following capabilities should be treated as future enhancements unless they have been separately implemented and verified:

- Cloud synchronization and account-based storage.
- Automated emails, push notifications, or background reminders.
- Bank or credit-card transaction detection.
- Live coupon discovery and validation.
- Automatic cancellation or merchant-side plan changes.
- Cross-device synchronization and household sharing.

The presence of a field or user-interface element does not by itself guarantee an external action. Integrations and automation must be implemented, tested, and explicitly disclosed before being represented as available.

## 16. Definition of Done

A release is considered ready when:

- All requirements assigned to the release are implemented.
- Core subscription, promotion, and payment-method flows pass functional testing.
- Billing calculations are tested against representative monthly, weekly, quarterly, and annual cases.
- Trial conversion and promotion expiration logic is tested across date boundaries.
- CSV export and JSON backup/restore are validated.
- Destructive actions have appropriate safeguards.
- Responsive and accessibility checks are completed.
- Known limitations are documented.
- No interface claims to perform a notification, integration, or merchant action that is not actually supported.

---

**Product principle:** Subscriptly should make recurring expenses predictable. Every subscription should have a clear cost, a known billing schedule where possible, transparent promotional terms, and an actionable next step.

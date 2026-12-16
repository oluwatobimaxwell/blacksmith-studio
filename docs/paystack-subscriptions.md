# Paystack subscriptions

Plans paid in naira through Paystack, beside Stripe in dollars. Built
behind `PAYSTACK_SUBSCRIPTIONS_ENABLED`, off until tested in Paystack
test mode. Turning it on wants `manage.py sync_plan_prices` run once.

## Decisions

- **Who sees Paystack:** everyone. Choosing a first plan asks how to pay
  when more than one provider sells plans, naira first for readers in
  Nigeria (by timezone), as top-ups do.
- **Yearly plans:** sold in naira too (`annually`).
- **Naira prices:** converted from the dollar catalog at `NGN_PER_USD`
  when published. A changed rate republishes every price; existing
  subscribers keep theirs until they change plan. A real price change
  still moves them a week before renewal, as on Stripe.
- **Seats mid-period:** added now, paid from the next payment; their
  credits start once it is paid. Paystack can't charge for seats today.

## How it works

- **Prices.** Each recurring plan price is a Paystack plan in kobo. A
  Paystack plan holds one amount, so extra seats are part of it: one
  plan per seat count ("School Starter + 12 extra seats"), made on first
  use and reused (`SeatBundlePrices`, `ProviderPrice.extra_seats`).
  Paystack can't archive a plan; a retired one is only unused here.
- **Checkout.** The first payment is a hosted transaction for exactly
  what was quoted: the plan with its seats, plus any trials. Its
  `charge.success` webhook starts the subscription on the card it saved,
  first charged a period later. Card only, so it can renew.
- **Sync.** `subscription.*` events re-read the subscription by code. A
  code no workspace holds was swapped away and is dropped. Paystack sends
  nothing when a renewal moves the period, so a paid or failed invoice
  re-reads it too, and an hourly sweep ends cancelled ones once their
  time runs out. Invoices are stored in catalog dollars, like top-ups.
- **Changes.** Paystack can't move a subscription to another plan, so
  every change is a swap: disable the old one, start the new one on the
  same card dated to the old one's next payment. The renewal date holds.
  A plan that costs more per day charges the difference for the days
  left first, always on Paystack's checkout page so the buyer sees and
  approves it (the change dialog names the naira amount); the swap
  happens on that payment's webhook. One costing less charges nothing
  and refunds nothing.
- **Invoices.** Paystack raises none for a first payment or a plan
  change, so each is recorded as a paid invoice from its webhook;
  renewals come from Paystack's own invoice events.
- **Cancelling** stops renewal; the paid time is kept, so there is no
  "cancel now". The portal is Paystack's manage link (card, cancel).
- **Billing email.** Paystack won't change a customer's email; a running
  subscription keeps the old one, new checkouts use the new one.

## Not done

- Resuming a cancelled Paystack subscription (Paystack's `enable`).
- Showing the naira amount on the change-plan and seat previews; they
  quote dollars, as they do for Stripe.

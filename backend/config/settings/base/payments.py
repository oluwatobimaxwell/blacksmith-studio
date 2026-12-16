"""Payments — how usage is charged, and who is allowed to charge it.

Like `attachments.py`, this module reads its own environment rather
than taking it from `env.py`: a provider's switch, its credentials and
the copy that goes with it have to agree with each other, and they are
easiest to keep in step sitting together.

**Turning a provider off is expressed as having no credentials for
it.** `X_ENABLED=false` means the keys are not read, so the provider
reports itself unconfigured and drops out of everything downstream on
its own — the offer list, the chooser, the slug the checkout endpoint
will accept, the floor the amount picker is allowed to reach. Nothing
in `apps/billing` learns a second word for "off"; the one question it
already asks — can this provider take money — answers both.

Two things follow from that, both deliberate:

*Webhook secrets are read whichever way the switch is set.* A payment
already in flight when a provider is turned off still has to settle,
and a blank verification secret would reject its webhook — money taken
and credits never delivered. Verifying a webhook for a provider we are
no longer offering costs nothing; refusing one costs a customer.

*Flutterwave's secret key does both jobs.* It authorises the outbound
call that mints a session **and** the re-query its webhook handler
makes before crediting anyone, so disabling Flutterwave does stall
settlement for anything mid-flight. Flutterwave retries a failed
webhook, so a short window heals itself when the provider comes back;
a long one wants the switch flipped back on until the queue drains.
"""

from config.settings.base.__utils__ import flag, number, running_tests, text


# A payment method's switch is on unless a deployment turns it off: a
# typo there would silently take a way to pay away from every buyer.
# `BILLING_ENABLED` is the opposite, off unless asked for.


def _credential(name: str, *, enabled: bool, default: str = '') -> str:
    """A key, or blank when its provider is switched off.

    The whole mechanism. Reading the environment conditionally is what
    keeps "we do not want this provider" from becoming a second flag
    every consumer has to remember to check.
    """
    return text(name, default) if enabled else ''


# --- Billing ---

# Master switch — when False, QuotaService.check returns allowed=True
# unconditionally and webhook dispatch becomes a no-op. Lets us roll
# out the billing app without breaking creates.
#
# Off unless asked for. `.env.example` and the staging compose both
# said so already; the code said the opposite, which meant CI ran as
# a billing deployment with no credentials — an environment
# `billing.E003` is right to object to and that nobody intended to
# create. An environment that charges says so.
BILLING_ENABLED = flag('BILLING_ENABLED')

# Billing model — how paid AI usage is gated and charged.
#   'plan'   — subscription-driven: a monthly included credit bundle
#              (from the org's plan) is spent first, then the purchased
#              wallet as overflow; plan limits + past-due gating apply.
#   'credit' — pure prepaid: no plan bundle, no plan limits, no past-due
#              gate. An action is allowed iff the org's purchased wallet
#              can cover it; the wallet is debited directly.
#   'usage'  — an instance a team runs on its own AI keys: every charge
#              is written, so usage shows per member and project, but
#              nothing is limited and nothing can be bought. Charges are
#              counted by the month; no wallet is touched. Needs no
#              payment provider.
# Every mode charges the same subject (the project's organization).
BILLING_MODE = text('BILLING_MODE', 'plan').lower()

# Who mints a session when the buyer did not choose one. The chooser
# sends a slug for every purchase it makes, so this is the answer for
# clients that have not been taught to ask.
DEFAULT_PAYMENT_PROVIDER = text('DEFAULT_PAYMENT_PROVIDER', 'stripe')

# Naira per US dollar: the rate `utils.money.Currencies` gives NGN, and
# so every naira price, charge and display. Prices are held in dollars.
# Bumped manually until a live FX feed lands.
NGN_PER_USD = number('NGN_PER_USD', 1400)

# How long the plan catalog is cached. Saving a plan clears it at once;
# the expiry only bounds a missed clear. Off under tests, whose rollbacks
# would otherwise leave an edited plan cached for the next test.
PLAN_CATALOG_CACHE_SECONDS = 0 if running_tests() else number('PLAN_CATALOG_CACHE_SECONDS', 60)

# An in-memory payment provider with every capability, for running the app
# without vendor keys. Refused at startup unless DEBUG is on.
BILLING_FAKE_PROVIDER = flag('BILLING_FAKE_PROVIDER', default=False)


# --- Stripe ---

# On unless a deployment says otherwise. Stripe is the default
# subscription provider, so switching it off in plan mode leaves only
# Paystack, and only with `PAYSTACK_SUBSCRIPTIONS_ENABLED`.
STRIPE_ENABLED = flag('STRIPE_ENABLED', default=True)

# Test keys (`sk_test_*`) in dev; live in prod.
STRIPE_API_KEY = _credential('STRIPE_API_KEY', enabled=STRIPE_ENABLED)
# Read regardless — see the module docstring.
STRIPE_WEBHOOK_SECRET = text('STRIPE_WEBHOOK_SECRET')

# Plan price ids aren't settings: `PlanPriceSync` publishes each plan price
# to Stripe and keeps the id on `ProviderPrice`.


# --- Flutterwave ---

# Credit top-ups only, charged in NGN — see
# `apps/billing/providers/flutterwave.py`.
FLUTTERWAVE_ENABLED = flag('FLUTTERWAVE_ENABLED', default=True)

# The secret key (`FLWSECK-*`) authorises every server-side call and is
# the only one the current flow reads.
FLUTTERWAVE_SECRET_KEY = _credential(
    'FLUTTERWAVE_SECRET_KEY', enabled=FLUTTERWAVE_ENABLED,
)
# The public key (`FLWPUBK-*`) is safe to expose and belongs to the
# browser: Flutterwave's inline checkout and its card-encryption step
# both take it. Our Standard-checkout flow happens entirely on the
# server, so nothing reads this yet — it is here because it is part of
# the same credential set, and because the inline path is the natural
# next step if we ever want to keep the payment on our own page.
FLUTTERWAVE_PUBLIC_KEY = _credential(
    'FLUTTERWAVE_PUBLIC_KEY', enabled=FLUTTERWAVE_ENABLED,
)
# The static string Flutterwave echoes back in the `verif-hash` header
# — named for what it does here, to sit alongside
# `STRIPE_WEBHOOK_SECRET`, but Flutterwave's dashboard labels the field
# **Secret hash**, on the same page as the webhook URL. Read regardless
# — see the module docstring.
FLUTTERWAVE_WEBHOOK_SECRET = text('FLUTTERWAVE_WEBHOOK_SECRET')

# --- Paystack ---

# Credit top-ups and, behind `PAYSTACK_SUBSCRIPTIONS_ENABLED`, plans,
# all charged in NGN — see `apps/billing/providers/paystack/`.
#
# Paystack signs its webhooks with the secret key rather than a
# separate hash, so unlike the other two this switch takes the
# verification credential with it: while Paystack is off, its
# callbacks cannot be checked and nothing in flight will settle.
# Paystack retries a failed webhook every few minutes and then hourly
# for 72 hours, so turning it back on inside that window drains the
# queue; past it, the transaction has to be reconciled by hand.
PAYSTACK_ENABLED = flag('PAYSTACK_ENABLED', default=True)

# The secret key (`sk_test_*` / `sk_live_*`) authorises every
# server-side call and verifies every webhook.
PAYSTACK_SECRET_KEY = _credential(
    'PAYSTACK_SECRET_KEY', enabled=PAYSTACK_ENABLED,
)
# The public key (`pk_test_*` / `pk_live_*`) is safe to expose and is
# what Paystack's inline checkout takes. Nothing reads it today — our
# flow is server-side — but it belongs to the same credential set.
PAYSTACK_PUBLIC_KEY = _credential(
    'PAYSTACK_PUBLIC_KEY', enabled=PAYSTACK_ENABLED,
)

# Plans, seats and plan changes in naira. Off until tested in Paystack
# test mode: off, Paystack sells top-ups only and is no
# `SubscriptionBilling`. Turning it on wants `sync_plan_prices` run once
# to publish the plans to Paystack.
PAYSTACK_SUBSCRIPTIONS_ENABLED = flag('PAYSTACK_SUBSCRIPTIONS_ENABLED', default=False)

#!/usr/bin/env bash
# Forward Stripe test-mode webhook events to the local backend.
# Requires the Stripe CLI:  brew install stripe/stripe-cli/stripe
# Auth once with `stripe login` before first use.
#
# The webhook secret printed by `stripe listen` on first run must be
# copied into STRIPE_WEBHOOK_SECRET in your .env.
set -euo pipefail
exec stripe listen --forward-to http://localhost:8000/api/webhooks/payment/stripe

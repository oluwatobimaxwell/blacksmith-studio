# Testing payments locally

Stripe and Paystack confirm every payment with a webhook, and they can't
reach `localhost`. The `tunnel` service gives the local backend a public
address so both can. Test mode only: never point live keys here.

## Start the tunnel

```bash
cd infra
docker compose --profile tunnel up -d tunnel
docker compose logs tunnel | grep trycloudflare.com
```

Give it about 15 seconds after starting: until Cloudflare registers the
tunnel, the address answers 530. The address looks like
`https://abc-123.trycloudflare.com`. It forwards to
the backend only, not the apps. It is new every time the tunnel starts, so
redo the two dashboard steps below each time. Stop it with
`docker compose stop tunnel`.

## Point Stripe at it (test mode)

1. Dashboard → **Developers → Webhooks → Add endpoint**.
2. URL: `<tunnel address>/api/webhooks/payment/stripe`.
   Use the sandbox the local `STRIPE_API_KEY` belongs to, or the events
   go elsewhere.
3. Events, the eight the backend handles:
   `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted`,
   `invoice.paid`, `invoice.payment_failed`, `invoice.finalized`,
   `charge.refunded`.
4. Copy the endpoint's **signing secret** (`whsec_…`) into `backend/.env`
   as `STRIPE_WEBHOOK_SECRET`, then `docker compose up -d backend`.

Delete the old endpoint when the address changes, or Stripe keeps
retrying a dead one.

## Point Paystack at it (test mode)

1. **Settings → API Keys & Webhooks**, test mode.
2. **Webhook URL**: `<tunnel address>/api/webhooks/payment/paystack`.

No separate secret: Paystack signs with the test secret key the backend
already uses.

To try plans in naira, set `PAYSTACK_SUBSCRIPTIONS_ENABLED=true`, restart
the backend, and run `python manage.py sync_plan_prices` once to make the
plans at Paystack.

## Check it works

- Buy credits or choose a plan in the app with a test card. The balance or
  plan updates within seconds of paying.
- Each dashboard lists the deliveries; a 200 means the backend took it.
  Use **Resend** there to replay an event.

## Notes

- The tunnel makes the local backend reachable by anyone with the
  address, as the internet sees any server. Stop it when you are done.
- Working with someone else? Each person needs their own tunnel and
  their own webhook endpoint, or one person's events land on the other's
  machine.
- `DJANGO_ALLOWED_HOSTS` allows `.trycloudflare.com` in the local compose
  file only.

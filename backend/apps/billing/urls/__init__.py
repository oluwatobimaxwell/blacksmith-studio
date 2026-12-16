"""Per-domain URL modules.

`urlpatterns` aggregates everything that mounts under `/api/billing/`.
Webhook routes stay in `webhooks.py` and are included separately under
`/api/webhooks/payment/` from `config/urls.py`.
"""

from .ai_balance import urlpatterns as ai_balance_urls
from .budgets import urlpatterns as budget_urls
from .checkout import urlpatterns as checkout_urls
from .credit_purchase import urlpatterns as credit_purchase_urls
from .credit_transaction import urlpatterns as credit_transaction_urls
from .credits import urlpatterns as credit_urls
from .extra_seats import urlpatterns as extra_seat_urls
from .invoices import urlpatterns as invoice_urls
from .plan_change import urlpatterns as plan_change_urls
from .plans import urlpatterns as plan_urls
from .portal import urlpatterns as portal_urls
from .pricing import urlpatterns as pricing_urls
from .subscription import urlpatterns as subscription_urls
from .usage import urlpatterns as usage_urls

urlpatterns = [
    *plan_urls,
    *pricing_urls,
    *subscription_urls,
    *checkout_urls,
    *plan_change_urls,
    *extra_seat_urls,
    *credit_purchase_urls,
    *credit_transaction_urls,
    *portal_urls,
    *invoice_urls,
    *credit_urls,
    *ai_balance_urls,
    *budget_urls,
    *usage_urls,
]

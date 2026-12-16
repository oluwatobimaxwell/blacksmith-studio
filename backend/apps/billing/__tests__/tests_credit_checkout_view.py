"""HTTP-layer tests for credit-purchase endpoints."""

from __future__ import annotations

from unittest import mock

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.organizations.services import OrganizationService

from apps.billing.services import BillingSubjectService, SubscriptionProvisioner
from apps.billing.__tests__.factories import make_user


@override_settings(DEFAULT_PAYMENT_PROVIDER='stripe', STRIPE_API_KEY='sk_test_x')
class CreditCheckoutSessionViewTests(APITestCase):
    def test_unauthenticated_returns_401(self) -> None:
        response = self.client.post('/api/billing/credit-checkout-session/', {})
        self.assertEqual(response.status_code, 401)

    def test_user_can_create_credit_session(self) -> None:
        user = make_user(email='buyer@x.io')
        self.client.force_authenticate(user)
        with mock.patch(
            'apps.billing.services.checkout.checkout_service.CheckoutService.create_credit_session',
            return_value='https://stripe.test/credits',
        ) as create:
            response = self.client.post('/api/billing/credit-checkout-session/', {
                'subject_kind': 'user',
                'credits': 1000,
                'success_path': '/settings/plans?credits=success',
                'cancel_path': '/settings/plans?credits=cancel',
            }, format='json')

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body['url'], 'https://stripe.test/credits')
        # amount_cents = ceil(credits × TOPUP.credit_price_usd_micros / 10_000)
        # = 1000 × 5000 / 10000 = 500 cents = $5.00 at $0.005/credit.
        self.assertEqual(body['amount_cents'], 500)
        kwargs = create.call_args.kwargs
        self.assertEqual(kwargs['subject'].organization.created_by, user)
        self.assertEqual(kwargs['credits'], 1000)

    def test_below_min_credits_returns_400(self) -> None:
        user = make_user(email='lowballer@x.io')
        self.client.force_authenticate(user)
        response = self.client.post('/api/billing/credit-checkout-session/', {
            'subject_kind': 'user',
            'credits': 50,
            'success_path': '/x', 'cancel_path': '/y',
        }, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('credits', response.json())

    @override_settings(
        STRIPE_API_KEY='sk_x',
        FLUTTERWAVE_SECRET_KEY='FLWSECK-x',
        PAYSTACK_SECRET_KEY='',
    )
    def test_bounds_the_amount_by_the_provider_taking_it(self) -> None:
        """500 credits is about ₦3,500: a real purchase in naira and
        beneath Stripe's floor. One product-wide minimum could only
        get one of those two right."""
        user = make_user(email='small@x.io')
        self.client.force_authenticate(user)

        def buy(provider: str, credits: int = 500):
            return self.client.post('/api/billing/credit-checkout-session/', {
                'subject_kind': 'user',
                'credits': credits,
                'provider': provider,
                'success_path': '/x', 'cancel_path': '/y',
            }, format='json')

        with mock.patch(
            'apps.billing.services.checkout.checkout_service.CheckoutService.create_credit_session',
            return_value='https://flutterwave.test/pay',
        ):
            self.assertEqual(buy('flutterwave').status_code, 200)

        # The naira floor is 500 credits.
        self.assertEqual(buy('flutterwave', credits=499).status_code, 400)
        refused = buy('stripe')
        self.assertEqual(refused.status_code, 400)
        # Named, because "at least 1,000" beside a screen that just
        # offered 500 reads as a bug rather than as Stripe's limit.
        self.assertIn('stripe', str(refused.json()['credits']).lower())

    def test_a_large_purchase_is_allowed(self) -> None:
        """There is no ceiling. The 100,000-credit cap that used to
        live here refused every purchase a team big enough to want one
        would make — twenty people at their monthly cap for six months
        is 600,000 — and could not tell that buyer apart from a typo."""
        user = make_user(email='whale@x.io')
        self.client.force_authenticate(user)
        with mock.patch(
            'apps.billing.services.checkout.checkout_service.CheckoutService.create_credit_session',
            return_value='https://stripe.test/credits',
        ) as create:
            response = self.client.post('/api/billing/credit-checkout-session/', {
                'subject_kind': 'user',
                'credits': 1_000_000,
                'success_path': '/x', 'cancel_path': '/y',
            }, format='json')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(create.call_args.kwargs['credits'], 1_000_000)

    @override_settings(
        STRIPE_API_KEY='sk_x',
        FLUTTERWAVE_SECRET_KEY='FLWSECK-x',
        PAYSTACK_SECRET_KEY='',
    )
    def test_sends_the_buyer_to_the_provider_they_chose(self) -> None:
        """Not the deployment default. Which money a card accepts is
        the one thing a setting cannot know."""
        user = make_user(email='chooser@x.io')
        self.client.force_authenticate(user)
        with mock.patch(
            'apps.billing.services.checkout.checkout_service.CheckoutService.create_credit_session',
            return_value='https://flutterwave.test/pay',
        ) as create:
            response = self.client.post('/api/billing/credit-checkout-session/', {
                'subject_kind': 'user',
                'credits': 1_000,
                'provider': 'flutterwave',
                'success_path': '/x', 'cancel_path': '/y',
            }, format='json')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(create.call_args.kwargs['provider_slug'], 'flutterwave')

    def test_falls_back_to_the_default_when_nobody_chose(self) -> None:
        """A client that has not been taught to ask still works."""
        user = make_user(email='quiet@x.io')
        self.client.force_authenticate(user)
        with mock.patch(
            'apps.billing.services.checkout.checkout_service.CheckoutService.create_credit_session',
            return_value='https://stripe.test/credits',
        ) as create:
            self.client.post('/api/billing/credit-checkout-session/', {
                'subject_kind': 'user',
                'credits': 1_000,
                'success_path': '/x', 'cancel_path': '/y',
            }, format='json')

        self.assertIsNone(create.call_args.kwargs['provider_slug'])

    @override_settings(
        STRIPE_API_KEY='sk_x',
        FLUTTERWAVE_SECRET_KEY='',
        PAYSTACK_SECRET_KEY='',
    )
    def test_refuses_a_provider_that_is_not_on_offer(self) -> None:
        """A stale client or a hand-edited request. Without this it
        reaches a perfectly registered provider holding no keys, and
        fails after the buyer has committed."""
        user = make_user(email='stale@x.io')
        self.client.force_authenticate(user)

        response = self.client.post('/api/billing/credit-checkout-session/', {
            'subject_kind': 'user',
            'credits': 1_000,
            'provider': 'flutterwave',
            'success_path': '/x', 'cancel_path': '/y',
        }, format='json')

        self.assertEqual(response.status_code, 400)
        self.assertIn('provider', response.json())


class CreditCheckoutAcademyScopeTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@academy.io')
        self.outsider = make_user(email='outsider@x.io')
        self.org = OrganizationService().create_academy(
            name='Academy', owner=self.owner, billing_email='b@academy.io',
        )
        SubscriptionProvisioner().ensure_subscription_shell(
            BillingSubjectService().for_organization(self.org),
        )

    def _payload(self) -> dict:
        return {
            'subject_kind': 'organization',
            'subject_id': str(self.org.pk),
            'credits': 1000,
            'success_path': '/x', 'cancel_path': '/y',
        }

    def test_outsider_returns_403(self) -> None:
        self.client.force_authenticate(self.outsider)
        response = self.client.post(
            '/api/billing/credit-checkout-session/', self._payload(), format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_admin_can_buy_credits_for_the_org(self) -> None:
        from apps.organizations.enums import ManagerRole, ManagerStatus
        from apps.organizations.models import OrganizationManager

        admin = make_user(email='admin@academy.io')
        OrganizationManager.objects.create(
            organization=self.org, user=admin,
            role=ManagerRole.ADMIN, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(admin)
        with mock.patch(
            'apps.billing.services.checkout.checkout_service.CheckoutService.create_credit_session',
            return_value='https://stripe.test/credits',
        ) as create:
            response = self.client.post(
                '/api/billing/credit-checkout-session/', self._payload(), format='json',
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(create.call_args.kwargs['subject'].organization, self.org)

    def test_instructor_cannot_buy_credits_for_the_org(self) -> None:
        from apps.organizations.enums import ManagerRole, ManagerStatus
        from apps.organizations.models import OrganizationManager

        instructor = make_user(email='inst@academy.io')
        OrganizationManager.objects.create(
            organization=self.org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(instructor)

        response = self.client.post(
            '/api/billing/credit-checkout-session/', self._payload(), format='json',
        )

        self.assertEqual(response.status_code, 403)

    def test_owner_can_top_up_org_wallet(self) -> None:
        self.client.force_authenticate(self.owner)
        with mock.patch(
            'apps.billing.services.checkout.checkout_service.CheckoutService.create_credit_session',
            return_value='https://stripe.test/x',
        ):
            response = self.client.post(
                '/api/billing/credit-checkout-session/', self._payload(), format='json',
            )
        self.assertEqual(response.status_code, 200)


class CreditConfigViewTests(APITestCase):
    @override_settings(
        STRIPE_API_KEY='sk_x',
        FLUTTERWAVE_SECRET_KEY='',
        PAYSTACK_SECRET_KEY='',
    )
    def test_returns_constants(self) -> None:
        user = make_user(email='reader@x.io')
        self.client.force_authenticate(user)
        response = self.client.get('/api/billing/credit-config/')
        self.assertEqual(response.status_code, 200)
        body = response.json()
        # $0.005/credit, and Stripe's $5 minimum charge → 1,000 credits.
        self.assertEqual(body['price_per_credit_micros'], 5_000)
        self.assertEqual(body['min_credits'], 1_000)
        # No `max_credits`: there is no ceiling, and a field naming one
        # would have the client draw a limit the server does not keep.
        self.assertNotIn('max_credits', body)

    @override_settings(STRIPE_API_KEY='sk_x', FLUTTERWAVE_SECRET_KEY='', PAYSTACK_SECRET_KEY='')
    def test_should_quote_the_plans_discount_and_name_the_plan_giving_it(self) -> None:
        from apps.organizations.enums import OrganizationKind
        from apps.organizations.__tests__.factories import make_workspace, on_plan

        workspace = on_plan(make_workspace(OrganizationKind.PERSONAL), 'plus')
        self.client.force_authenticate(workspace.created_by)

        body = self.client.get(f'/api/billing/credit-config/?organization={workspace.pk}').json()

        self.assertEqual(
            (body['price_per_credit_micros'], body['standard_price_per_credit_micros'], body['discount_percent']),
            (4_750, 5_000, 5),
        )
        self.assertEqual(body['discount_plan_name'], 'Plus')

    @override_settings(STRIPE_API_KEY='sk_x', FLUTTERWAVE_SECRET_KEY='', PAYSTACK_SECRET_KEY='')
    def test_should_name_no_plan_without_a_discount(self) -> None:
        self.client.force_authenticate(make_user(email='solo@x.io'))

        body = self.client.get('/api/billing/credit-config/').json()

        self.assertEqual((body['discount_percent'], body['discount_plan_name']), (0, ''))

    @override_settings(
        STRIPE_API_KEY='sk_x',
        FLUTTERWAVE_SECRET_KEY='FLWSECK-x',
        PAYSTACK_SECRET_KEY='',
    )
    def test_lets_the_picker_reach_the_lowest_floor_on_offer(self) -> None:
        """The amount is named before the provider is chosen, so the
        picker has to allow what the cheapest way to pay allows —
        otherwise the 500-credit naira purchase is unreachable."""
        user = make_user(email='floor-reader@x.io')
        self.client.force_authenticate(user)

        body = self.client.get('/api/billing/credit-config/').json()

        self.assertEqual(body['min_credits'], 500)
        self.assertEqual(
            {p['slug']: p['min_credits'] for p in body['providers']},
            {'stripe': 1_000, 'flutterwave': 500},
        )

    @override_settings(
        STRIPE_API_KEY='sk_x',
        FLUTTERWAVE_SECRET_KEY='FLWSECK-x',
        PAYSTACK_SECRET_KEY='',
    )
    def test_offers_every_configured_provider_with_its_currency(self) -> None:
        """The reason this is on the wire at all. The price is quoted
        in USD whoever takes it, so a client left to guess shows a
        dollar figure to someone about to be debited in naira."""
        user = make_user(email='both-reader@x.io')
        self.client.force_authenticate(user)

        body = self.client.get('/api/billing/credit-config/').json()

        self.assertEqual(
            {p['slug']: p['charge_currency'] for p in body['providers']},
            {'stripe': 'USD', 'flutterwave': 'NGN'},
        )
        # The quote itself does not move — only who converts it.
        self.assertEqual(body['price_per_credit_micros'], 5_000)

    @override_settings(
        STRIPE_API_KEY='sk_x',
        FLUTTERWAVE_SECRET_KEY='',
        PAYSTACK_SECRET_KEY='',
    )
    def test_leaves_out_a_provider_with_no_credentials(self) -> None:
        """Registered is not the same question as usable. Offering a
        second button that dies on the redirect is worse than offering
        one."""
        user = make_user(email='one-reader@x.io')
        self.client.force_authenticate(user)

        body = self.client.get('/api/billing/credit-config/').json()

        self.assertEqual([p['slug'] for p in body['providers']], ['stripe'])


class CreditPurchasesViewTests(APITestCase):
    def test_user_sees_only_own_purchases(self) -> None:
        alice = make_user(email='alice@x.io')
        bob = make_user(email='bob@x.io')

        from apps.organizations.services import DefaultOrganizationService

        from apps.billing.models import CreditPurchase
        CreditPurchase.objects.create(
            organization=DefaultOrganizationService.ensure_for(alice),
            credits_added=100, amount_paid_cents=500,
            provider='stripe', provider_checkout_session_id='cs_alice',
            status='succeeded',
        )
        CreditPurchase.objects.create(
            organization=DefaultOrganizationService.ensure_for(bob),
            credits_added=200, amount_paid_cents=1000,
            provider='stripe', provider_checkout_session_id='cs_bob',
            status='succeeded',
        )

        self.client.force_authenticate(alice)
        response = self.client.get('/api/billing/credit-purchases/')
        self.assertEqual(response.status_code, 200)
        body = response.json()
        # Paginated: the count is what the wallet surface reports, and
        # it counts the caller's receipts only.
        self.assertEqual(body['count'], 1)
        self.assertEqual(body['results'][0]['credits_added'], 100)

    def test_row_carries_what_a_receipt_is_asked_for(self) -> None:
        """Who took the money, what they debited, and the reference to
        quote when asking about it."""
        user = make_user(email='receipt@x.io')

        from apps.organizations.services import DefaultOrganizationService

        from apps.billing.models import CreditPurchase
        CreditPurchase.objects.create(
            organization=DefaultOrganizationService.ensure_for(user),
            credits_added=10_000, amount_paid_cents=5000,
            provider='stripe', provider_checkout_session_id='cs_receipt',
            provider_payment_intent_id='pi_receipt',
            status='succeeded',
        )

        self.client.force_authenticate(user)
        row = self.client.get(
            '/api/billing/credit-purchases/',
        ).json()['results'][0]

        self.assertEqual(
            row['organization_name'],
            DefaultOrganizationService.ensure_for(user).name,
        )
        self.assertEqual(row['provider_label'], 'Stripe')
        self.assertEqual(row['charge_currency_label'], 'dollars')
        self.assertEqual(row['payment_reference'], 'pi_receipt')

    def test_a_manual_sale_claims_no_currency(self) -> None:
        """A bank transfer has no provider to ask what it debited, and
        guessing dollars would be a claim about somebody's money."""
        user = make_user(email='manual@x.io')

        from apps.organizations.services import DefaultOrganizationService

        from apps.billing.models import CreditPurchase
        CreditPurchase.objects.create(
            organization=DefaultOrganizationService.ensure_for(user),
            credits_added=500, amount_paid_cents=250,
            provider='manual', provider_checkout_session_id='manual:1',
            provider_payment_intent_id='TRF-8891',
            status='succeeded',
        )

        self.client.force_authenticate(user)
        row = self.client.get(
            '/api/billing/credit-purchases/',
        ).json()['results'][0]

        self.assertEqual(row['charge_currency_label'], '')
        self.assertEqual(row['payment_reference'], 'TRF-8891')

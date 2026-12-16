"""The trial-ending email says what happens when the trial ends: a
personal workspace moves to the free plan and keeps working, a school
goes read-only until it chooses a plan, and a card on file carries the
paid plan on."""

from __future__ import annotations

from datetime import timedelta
from django.core import mail
from django.test import TestCase
from django.utils import timezone

from apps.billing.emails import TrialEndingEmail
from apps.billing.__tests__.factories import make_academy_subject, make_subject


class TrialEndingEmailTests(TestCase):
    def send(self, subject, **fields) -> dict[str, str]:
        subscription = subject.subscription
        subscription.trial_end = timezone.now() + timedelta(days=3)
        for name, value in fields.items():
            setattr(subscription, name, value)
        subscription.save()
        mail.outbox.clear()
        TrialEndingEmail(subject=subject, days_remaining=3).send()
        [message] = mail.outbox
        return {'subject': message.subject, 'body': message.body, 'html': message.alternatives[0][0]}

    def test_should_tell_a_personal_workspace_it_keeps_working_on_the_free_plan(self) -> None:
        sent = self.send(make_subject())

        self.assertEqual(sent['subject'], 'Your free trial ends in 3 days')
        self.assertIn('your workspace moves to the Free plan and everything you have made stays', sent['body'])
        self.assertIn('250 credits a month and no live previews', sent['body'])
        self.assertIn('See plans:', sent['body'])
        self.assertIn('moves to the Free plan', sent['html'])

    def test_should_link_to_the_workspace_plans_page(self) -> None:
        subject = make_subject()
        sent = self.send(subject)

        self.assertIn(f'/{subject.organization.id}/org/settings/billing/plans', sent['html'])

    def test_should_tell_a_school_it_goes_read_only_until_it_chooses_a_plan(self) -> None:
        sent = self.send(make_academy_subject())

        self.assertIn('nothing new starts until you choose a plan', sent['body'])
        self.assertNotIn('Free plan', sent['body'])

    def test_should_say_the_paid_plan_starts_when_a_card_is_on_file(self) -> None:
        sent = self.send(make_subject(), provider_subscription_id='sub_paid')

        self.assertIn('starts automatically when it ends', sent['body'])
        self.assertNotIn('Free plan', sent['body'])

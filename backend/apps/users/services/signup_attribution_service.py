"""`SignupAttributionService` — saving who sent a user when they register."""

from __future__ import annotations

from apps.users.models import SignupAttribution

__all__ = ['SignupAttributionService']

FIELDS = ('utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'referrer', 'landing_path')


class SignupAttributionService:
    """Kept once, when the account is created, from the first visit the
    browser remembered. A sign-up with nothing to say, a direct visit,
    records nothing. Values are cut to their columns rather than refused."""

    def record(self, user, data: dict | None) -> SignupAttribution | None:
        if not data:
            return None
        values = {
            field: str(data.get(field) or '')[: SignupAttribution._meta.get_field(field).max_length]
            for field in FIELDS
        }
        if not any(values.values()):
            return None
        return SignupAttribution.objects.create(user=user, first_seen_at=data.get('first_seen_at'), **values)

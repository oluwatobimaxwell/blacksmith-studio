"""Academy (organisations) audit-only notification handlers.

The actual emails ship from `apps.organizations.emails`; these
handlers write the inbox + audit receipt only."""

from . import handlers  # noqa: F401

"""Shared fixtures for the review tests.

`_finding` lived in three of these modules with the same fields and a
different subset each time, so a required field landing on `Finding`
broke three fixtures instead of one.
"""

from services.developer.review.findings import Finding

__all__ = ['finding']


def finding(**overrides) -> Finding:
    """A valid finding. Override whatever the test is about."""
    return Finding(**{
        'file': 'app/views.py',
        'line': 12,
        'severity': 'medium',
        'summary': 'Unbounded query',
        'failure_scenario': 'A project with 10k tasks loads every row.',
        'things_to_learn': (
            'The queryset is evaluated in full before the slice, so '
            'the whole table lands in memory first — see '
            '[Limiting QuerySets](https://docs.djangoproject.com'
            '/en/5.0/topics/db/queries/#limiting-querysets).'
        ),
        **overrides,
    })

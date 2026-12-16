"""`ReviewScript` — what a feature environment's router puts in its pages for design review in the studio."""

from __future__ import annotations

from urllib.parse import urlparse

from utils.instance import InstanceValues

__all__ = ['ReviewScript']


class ReviewScript:
    """The studio's snip script, served by the team app at `/snip.js`, and the studio's origin, which alone may frame a
    feature environment and talk to the script. Only feature environments are reviewed this way, never staging or
    production."""

    @staticmethod
    def settings() -> dict:
        app = InstanceValues.address('TEAM_APP_URL')
        address = urlparse(app)
        return {'script': f'{app}/snip.js', 'origins': [f'{address.scheme}://{address.netloc}']}

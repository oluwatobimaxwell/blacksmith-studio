"""`AppPublishState` — where publishing an app built in Studio has got to."""

from django.db import models

__all__ = ['AppPublishState']


class AppPublishState(models.TextChoices):
    #: Its save is being built in a build box.
    BUILDING = 'building', 'Building'
    PUBLISHED = 'published', 'Published'
    #: The checks an upload goes through, or its code, turned it down: `message` says why.
    REFUSED = 'refused', 'Refused'
    #: It stopped for a reason not the app's, such as no machine to build on: publishing again may work.
    FAILED = 'failed', 'Failed'

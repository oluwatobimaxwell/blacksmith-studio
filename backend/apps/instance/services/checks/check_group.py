from django.db import models


class CheckGroup(models.TextChoices):
    SERVER = 'server', 'Server settings'
    HTTPS = 'https', 'HTTPS'
    DATABASE = 'database', 'Database'
    QUEUES = 'queues', 'Cache and queues'
    SANDBOXES = 'sandboxes', 'Sandboxes'
    SEARCH = 'search', 'Search'
    CLOCK = 'clock', 'Clock'

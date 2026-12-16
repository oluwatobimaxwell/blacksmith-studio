from django.db import models

__all__ = ['LeaveReason']


class LeaveReason(models.TextChoices):
    """Why someone is deleting their account, in their words. "Something else" asks them to say."""

    NOT_USING = 'not_using', "I don't use it enough"
    NOT_HELPFUL = 'not_helpful', "It didn't help me grow as a developer"
    TOO_EXPENSIVE = 'too_expensive', 'It costs too much'
    FOUND_ANOTHER = 'found_another', 'I found something that suits me better'
    SOMETHING_BROKE = 'something_broke', "Something didn't work for me"
    PRIVACY = 'privacy', "I'm worried about my privacy"
    OTHER = 'other', 'Something else'

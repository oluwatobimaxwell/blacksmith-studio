from django.db import models

__all__ = ['SignInMethod']


class SignInMethod(models.TextChoices):
    """How people sign in to an instance."""

    #: An email and a password, kept by the instance itself.
    PASSWORD = 'password', 'Accounts on this Studio'
    #: A Firebase project of the instance's own, which also offers Google and GitHub.
    FIREBASE = 'firebase', 'Firebase'

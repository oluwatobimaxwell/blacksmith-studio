"""Mounted at `/api/scaffold/`, apart from the catalogue.

Starter code is not a road map's alone: the empty-repository route
asks the same two questions with no road map anywhere near it. Nesting
this under `/api/blueprints/` would have said otherwise, and it would
have collided with the catalogue's own slug lookup besides.
"""

from django.urls import path

from apps.scaffolds.views import ScaffoldOptionsView

urlpatterns = [
    path('stacks/', ScaffoldOptionsView.as_view(), name='scaffold-stacks'),
]

"""Manager-side endpoints not scoped under /<org_id>/.

Today: only the accept-invite endpoint, which the invitee hits before
they have an org membership.
"""

from django.urls import path

from apps.organizations.views import AcceptManagerInviteView

urlpatterns = [
    path(
        'managers/accept/',
        AcceptManagerInviteView.as_view(),
        name='organization-managers-accept',
    ),
]

from django.urls import path

from apps.github.views import (
    ActiveReviewsView,
    CancelActiveReviewView,
    ConnectionStatusView,
    ConnectionView,
    ConnectView,
    GithubInstallationView,
    GithubProjectInstallUrlView,
    OauthUrlView,
    OrgsView,
    RepoAvailabilityView,
    ReposView,
    ReviewRequestView,
)

urlpatterns = [
    path('connection/', ConnectionView.as_view(), name='github-connection'),
    path(
        'connection/status/',
        ConnectionStatusView.as_view(),
        name='github-connection-status',
    ),
    path(
        'installation/',
        GithubInstallationView.as_view(),
        name='github-installation',
    ),
    path('oauth-url/', OauthUrlView.as_view(), name='github-oauth-url'),
    path('connect/', ConnectView.as_view(), name='github-connect'),
    path('orgs/', OrgsView.as_view(), name='github-orgs'),
    path('repos/', ReposView.as_view(), name='github-repos'),
    path(
        'repos/availability/',
        RepoAvailabilityView.as_view(),
        name='github-repo-availability',
    ),

    path(
        'projects/<uuid:project_id>/prs/<int:pr_number>/review',
        ReviewRequestView.as_view(),
        name='github-review-request',
    ),
    path(
        'projects/<uuid:project_id>/install-url',
        GithubProjectInstallUrlView.as_view(),
        name='github-project-install-url',
    ),
    path(
        'projects/<uuid:project_id>/active-reviews',
        ActiveReviewsView.as_view(),
        name='github-active-reviews',
    ),
    path(
        'projects/<uuid:project_id>/active-reviews/<int:pr_number>/cancel',
        CancelActiveReviewView.as_view(),
        name='github-active-review-cancel',
    ),
]

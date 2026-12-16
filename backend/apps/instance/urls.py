from django.urls import path

from apps.instance.views import InstanceView
from apps.instance.views.setup import (
    SetupChecksView,
    SetupFinishView,
    SetupGithubCallbackView,
    SetupGithubStartView,
    SetupOwnerView,
    SetupReviewView,
    SetupStateView,
    SetupStepTestView,
    SetupStepValuesView,
    SetupWorkspaceView,
)

urlpatterns = [
    path('', InstanceView.as_view(), name='instance'),
    path('setup/', SetupStateView.as_view(), name='instance-setup'),
    path('setup/checks/', SetupChecksView.as_view(), name='instance-setup-checks'),
    path('setup/owner/', SetupOwnerView.as_view(), name='instance-setup-owner'),
    path('setup/workspace/', SetupWorkspaceView.as_view(), name='instance-setup-workspace'),
    path('setup/github/manifest/', SetupGithubStartView.as_view(), name='instance-setup-github-manifest'),
    path('setup/github/callback/', SetupGithubCallbackView.as_view(), name='instance-setup-github-callback'),
    path('setup/review/', SetupReviewView.as_view(), name='instance-setup-review'),
    path('setup/finish/', SetupFinishView.as_view(), name='instance-setup-finish'),
    path('setup/steps/<str:step>/', SetupStepValuesView.as_view(), name='instance-setup-step'),
    path('setup/steps/<str:step>/test/', SetupStepTestView.as_view(), name='instance-setup-step-test'),
]

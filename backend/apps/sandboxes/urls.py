from django.urls import include, path

from apps.sandboxes.views import GithubTokenView, git_gate

urlpatterns = [
    # Before the gate's own route, which would take any path under the token.
    path('<str:token>/agent/github-token', GithubTokenView.as_view(), name='agent-github-token'),
    path('', include('apps.connectors.urls.gateway')),
    path('<str:token>/<path:path>', git_gate, name='git-gate'),
]

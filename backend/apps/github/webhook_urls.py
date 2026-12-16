from django.urls import path

from apps.github.views import GithubWebhookView

urlpatterns = [
    path('github', GithubWebhookView.as_view(), name='github-webhook'),
]

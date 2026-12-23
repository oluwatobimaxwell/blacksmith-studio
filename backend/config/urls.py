"""
URL configuration for Blacksmith Studio.
"""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import path, include

from config.health import HealthView
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)

urlpatterns = [
    path('health/', HealthView.as_view(), name='health'),
    path('admin/', admin.site.urls),
    # OpenAPI schema & documentation
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    # Auth endpoints
    path('api/auth/', include('apps.users.urls')),
    path('api/tours/', include('apps.users.urls_tours')),
    path('api/studio-settings/', include('apps.users.urls_studio_settings')),
    # Resource endpoints (auto-registered by blacksmith make:resource)
    path('api/projects/', include('apps.projects.urls')),
    path('api/projects/', include('apps.connectors.urls.project')),
    path('api/projects/', include('apps.studio_apps.urls.project')),
    path('api/apps/', include('apps.studio_apps.urls.app_api')),
    path('api/connectors/', include('apps.connectors.urls.sign_in')),
    path('api/projects/', include('apps.security.urls')),
    path('api/github/', include('apps.github.urls')),
    path('api/ai/', include('apps.ai.urls')),
    path('api/sprints/', include('apps.sprints.urls.sprints')),
    path('api/tasks/', include('apps.sprints.urls.tasks')),
    path('api/flow/', include('apps.sprints.flow.urls')),
    path('api/project-sessions/', include('apps.sprints.urls.project_sessions')),
    path('api/sprint-studio/', include('apps.sprints.urls.sprint_studio')),
    path('api/task-document/', include('apps.sprints.urls.task_document')),
    path('api/billing/', include('apps.billing.urls')),
    path('api/organizations/', include('apps.organizations.urls')),
    path('api/organizations/', include('apps.standups.urls')),
    path('api/organizations/', include('apps.connectors.urls.organization')),
    path('api/organizations/', include('apps.studio_apps.urls.organization')),
    path('api/organizations/', include('apps.machines.urls')),
    path('api/machines/', include('apps.machines.agent_urls')),
    path('api/notifications/', include('apps.notifications.urls')),
    path('api/webhooks/', include('apps.github.webhook_urls')),
    # A sandbox's only way to GitHub. Git's own protocol, not the API.
    path('git-gate/', include('studio.agent.session.urls')),
    path('git-gate/', include('apps.studio_apps.urls.agent')),
    path('git-gate/', include('apps.sandboxes.urls')),
    # And its only way to the model, with a credential it never holds.
    path('model-gate/', include('apps.sandboxes.model_gate_urls')),
    # Pictures sent in a chat, for the model's provider to fetch.
    path('chat-pictures/', include('apps.sprints.urls.chat_pictures')),
    path('api/webhooks/payment/', include('apps.billing.urls.webhooks')),
    path('api/comments/', include('apps.comments.urls')),
    path('api/instance/', include('apps.instance.urls')),
    path('api/scaffold/', include('apps.scaffolds.urls')),
    path('api/previews/', include('apps.previews.urls')),
    path('api/deployments/', include('apps.deployments.urls')),
    path('api/search/', include('apps.search.urls')),
    path('api/uploads/', include('apps.uploads.urls')),
    # blacksmith:urls
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

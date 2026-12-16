from django.urls import path

from apps.sandboxes.views.model_gate import model_gate

urlpatterns = [
    # No token in the path: the grant is the request's bearer token, so it
    # stays out of access logs.
    path('<path:path>', model_gate, name='model-gate'),
]

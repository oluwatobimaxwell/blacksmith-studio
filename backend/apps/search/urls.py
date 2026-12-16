from django.urls import path

from apps.search.views import LinkSearchView, SearchView

urlpatterns = [
    path('', SearchView.as_view(), name='search'),
    path('link/', LinkSearchView.as_view(), name='link-search'),
]

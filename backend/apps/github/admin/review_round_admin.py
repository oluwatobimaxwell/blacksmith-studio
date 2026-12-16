from django.contrib import admin

from apps.github.models import ReviewRound

__all__ = ['ReviewRoundAdmin']


@admin.register(ReviewRound)
class ReviewRoundAdmin(admin.ModelAdmin):
    list_display = (
        'pull_request', 'commit_sha', 'findings_total', 'model', 'posted_at',
    )
    list_filter = ('mention_triggered',)
    search_fields = ('pull_request__project__name', 'commit_sha', 'model')
    ordering = ('-posted_at',)
    readonly_fields = ('id', 'created_at', 'updated_at')

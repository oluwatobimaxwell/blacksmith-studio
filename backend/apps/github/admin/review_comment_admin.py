from django.contrib import admin

from apps.github.models import ReviewComment

__all__ = ['ReviewCommentAdmin']


@admin.register(ReviewComment)
class ReviewCommentAdmin(admin.ModelAdmin):
    list_display = (
        'pull_request', 'role', 'source', 'posted_at', 'github_comment_id',
    )
    list_filter = ('role', 'source')
    search_fields = ('pull_request__project__name', 'body')
    ordering = ('-posted_at',)
    readonly_fields = ('id', 'created_at', 'updated_at')

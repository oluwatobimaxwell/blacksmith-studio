"""Every kind Studio can search, and the family each belongs to."""

from .base import SearchSource
from .code_chat_source import CodeChatSource
from .context import SearchContext
from .conversation import ChannelSource, MeetingSource, MessageSource
from .knowledge import DocumentSource, NoteSource
from .people import MemberSource, TeammateSource
from .places import ProjectSource
from .plain_chat_source import PlainChatSource
from .search_sources import SearchSources
from .work import SprintSource, TaskSource

SearchSources.register('chats', CodeChatSource(), PlainChatSource())
SearchSources.register('work', TaskSource(), SprintSource())
SearchSources.register('knowledge', DocumentSource(), NoteSource())
SearchSources.register('conversation', ChannelSource(), MessageSource(), MeetingSource())
SearchSources.register('people', TeammateSource(), MemberSource())
SearchSources.register('places', ProjectSource())

__all__ = ['SearchContext', 'SearchSource', 'SearchSources']

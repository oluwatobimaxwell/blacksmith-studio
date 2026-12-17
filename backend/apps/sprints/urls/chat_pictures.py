from django.urls import path

from apps.sprints.views.chat_picture import ChatPictureView

urlpatterns = [
    path('<str:token>', ChatPictureView.as_view(), name='chat-picture'),
]

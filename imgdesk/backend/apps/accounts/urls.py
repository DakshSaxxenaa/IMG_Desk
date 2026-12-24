from django.urls import path
from .views import login_view, signup_view, logout_view, me_view

urlpatterns = [
    path("login/", login_view, name="auth-login"),
    path("signup/", signup_view, name="auth-signup"),
    path("logout/", logout_view, name="auth-logout"),
    path("me/", me_view, name="auth-me"),
]
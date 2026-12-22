from django.urls import include, path
from rest_framework.routers import DefaultRouter
from apps.issues.views import IssueViewSet

router = DefaultRouter()
router.register(r"issues", IssueViewSet, basename="issue")

urlpatterns = [
    path("", include(router.urls)),
]
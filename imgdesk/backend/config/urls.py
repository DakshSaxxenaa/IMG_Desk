from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.contrib.staticfiles.urls import staticfiles_urlpatterns
from django.http import JsonResponse
from django.urls import include, path

def health_check(request):
    return JsonResponse({"status": "ok", "service": "img-desk-backend"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check),
    path("api/", include("apps.issues.urls")),
    path("", include("apps.mcp.urls")),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/incidents/", include("apps.incidents.urls")),
]

if settings.DEBUG:
    urlpatterns += staticfiles_urlpatterns()    
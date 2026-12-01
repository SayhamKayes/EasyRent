from django.urls import include, path
from .views import api_health

urlpatterns = [
    path("health/", api_health, name="api-health"),
    path("auth/", include("users.urls")),
    path("", include("vehicles.urls")),
    path("", include("bookings.urls")),
]

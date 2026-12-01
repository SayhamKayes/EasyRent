from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import CategoryViewSet, VehicleViewSet

router = DefaultRouter()
router.register(r"categories", CategoryViewSet, basename="category")
router.register(r"vehicles", VehicleViewSet, basename="vehicle")

urlpatterns = [
    path("", include(router.urls)),
]

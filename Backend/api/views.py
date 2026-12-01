from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def api_health(request):
    """Health and service endpoint for EasyRent API."""
    return Response(
        {
            "service": "EasyRent REST API",
            "status": "ok",
            "endpoints": {
                "auth": "/api/auth/",
                "categories": "/api/categories/",
                "vehicles": "/api/vehicles/",
                "bookings": "/api/bookings/",
            },
        }
    )

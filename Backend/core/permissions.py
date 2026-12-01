from rest_framework import permissions


class IsCarOwner(permissions.BasePermission):
    """Allows write access only to authenticated users with role='owner'."""

    message = "Only car owner accounts can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and getattr(request.user, "role", None) == "owner"
        )


class IsClient(permissions.BasePermission):
    """Allows access only to authenticated users with role='client'."""

    message = "Only client accounts can book vehicles."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and getattr(request.user, "role", None) == "client"
        )


class IsVehicleOwnerOrReadOnly(permissions.BasePermission):
    """Read-only for everyone; write/delete only for the owning car owner."""

    message = "You can only modify vehicles that you own."

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(
            request.user
            and request.user.is_authenticated
            and obj.owner_id == request.user.id
        )

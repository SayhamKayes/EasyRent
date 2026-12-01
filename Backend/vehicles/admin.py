from django.contrib import admin
from .models import Category, Vehicle


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "owner", "daily_rate", "location", "is_available")
    list_filter = ("category", "transmission", "fuel_type", "is_available")
    search_fields = ("title", "make", "model_name", "location")

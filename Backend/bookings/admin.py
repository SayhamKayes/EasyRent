from django.contrib import admin
from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ("id", "vehicle", "client", "start_date", "end_date", "total_price", "status")
    list_filter = ("status", "start_date")
    search_fields = ("vehicle__title", "client__email", "client__full_name")

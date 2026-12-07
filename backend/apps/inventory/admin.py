from django.contrib import admin

from .models import ProductStock, StockOption, StockTransaction

# Register your models here.


class ReadOnlyAdmin(admin.ModelAdmin):

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(ProductStock)
class ProductStockAdmin(ReadOnlyAdmin):
    list_display = ("sku", "product", "quantity", "updated_at")
    search_fields = ("sku", "product__ProductName")
    list_select_related = ("product",)


@admin.register(StockOption)
class StockOptionAdmin(ReadOnlyAdmin):
    list_display = ("stock", "sub_variant")
    list_select_related = (
        "stock",
        "sub_variant__variant",
    )


@admin.register(StockTransaction)
class StockTransactionAdmin(ReadOnlyAdmin):
    list_display = (
        "stock",
        "transaction_type",
        "quantity",
        "stock_before",
        "stock_after",
        "created_by",
        "created_at",
    )
    list_filter = ("transaction_type", "created_at")
    search_fields = ("stock__sku",)
    list_select_related = ("stock", "created_by")
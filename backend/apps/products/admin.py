from django.contrib import admin
from .models import Products, Variant, SubVariant

# Register your models here.


@admin.register(Products)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "ProductID",
        "ProductCode",
        "ProductName",
        "TotalStock",
        "Active",
        "CreatedDate",
    )
    search_fields = ("ProductName", "ProductCode")
    list_filter = ("Active", "IsFavourite")
    readonly_fields = ("TotalStock", "CreatedDate", "UpdatedDate")
    list_select_related = ("CreatedUser",)


@admin.register(Variant)
class VariantAdmin(admin.ModelAdmin):
    list_display = ("name", "product")
    search_fields = ("name", "product__ProductName")
    list_select_related = ("product",)


@admin.register(SubVariant)
class SubVariantAdmin(admin.ModelAdmin):
    list_display = ("value", "variant")
    search_fields = ("value", "variant__name")
    list_select_related = ("variant", "variant__product")
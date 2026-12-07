import uuid

from django.db import models
from decimal import Decimal
from django.utils.translation import gettext_lazy as _
from versatileimagefield.fields import VersatileImageField

# Create your models here.

class ProductIDCounter(models.Model):
    last_id = models.BigIntegerField(default=1000)

    class Meta:
        db_table = "products_id_counter"

    def __str__(self):
        return str(self.last_id)
    
class Products(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )
    ProductID = models.BigIntegerField(unique=True)
    ProductCode = models.CharField(max_length=255, unique=True)
    ProductName = models.CharField(max_length=255)
    ProductImage = VersatileImageField(
        upload_to="uploads/",
        blank=True,
        null=True
    )
    CreatedDate = models.DateTimeField(auto_now_add=True)
    UpdatedDate = models.DateTimeField(blank=True, null=True)
    CreatedUser = models.ForeignKey(
        "auth.User",
        related_name="user%(class)s_objects",
        on_delete=models.CASCADE
    )
    IsFavourite = models.BooleanField(default=False)
    Active = models.BooleanField(default=True)
    HSNCode = models.CharField(
        max_length=255,
        blank=True,
        null=True
    )
    TotalStock = models.DecimalField(
        default=0.00,
        max_digits=20,
        decimal_places=8,
        blank=True,
        null=True
    )

    class Meta:
        db_table = "products_product"
        verbose_name = _("product")
        verbose_name_plural = _("products")
        unique_together = (("ProductCode", "ProductID"),)
        ordering = ("-CreatedDate", "ProductID")

    def __str__(self):
        return self.ProductName


class Variant(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )
    product = models.ForeignKey(
        Products,
        on_delete=models.CASCADE,
        related_name="variants"
    )
    name = models.CharField(max_length=100)

    class Meta:
        db_table = "products_variant"
        constraints = [
            models.UniqueConstraint(
                fields=["product", "name"],
                name="unique_product_variant"
            )
        ]

    def __str__(self):
        return f"{self.product.ProductName} - {self.name}"


class SubVariant(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )
    variant = models.ForeignKey(
        Variant,
        on_delete=models.CASCADE,
        related_name="options"
    )
    value = models.CharField(max_length=100)

    class Meta:
        db_table = "products_subvariant"
        constraints = [
            models.UniqueConstraint(
                fields=["variant", "value"],
                name="unique_variant_option"
            )
        ]

    def __str__(self):
        return f"{self.variant.name} - {self.value}"


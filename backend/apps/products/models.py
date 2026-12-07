import uuid

from django.db import models
from decimal import Decimal
from django.utils.translation import gettext_lazy as _
from versatileimagefield.fields import VersatileImageField

# Create your models here.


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



class ProductStock(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )
    product = models.ForeignKey(
        "products.Products",
        on_delete=models.CASCADE,
        related_name="stocks"
    )
    options = models.ManyToManyField(
        "products.SubVariant",
        through="StockOption",
        related_name="stock_combinations"
    )
    sku = models.CharField(
        max_length=255,
        unique=True
    )
    combination_key = models.CharField(max_length=64)

    quantity = models.DecimalField(
        max_digits=20,
        decimal_places=8,
        default=Decimal("0.00")
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "inventory_product_stock"
        constraints = [
            models.UniqueConstraint(
                fields=["product", "combination_key"],
                name="unique_product_stock_combination"
            ),
            models.CheckConstraint(
                condition=models.Q(quantity__gte=0),
                name="stock_quantity_non_negative"
            )
        ]

    def __str__(self):
        return self.sku


class StockOption(models.Model):
    stock = models.ForeignKey(
        ProductStock,
        on_delete=models.CASCADE,
        related_name="stock_options"
    )
    sub_variant = models.ForeignKey(
        "products.SubVariant",
        on_delete=models.PROTECT,
        related_name="stock_options"
    )

    class Meta:
        db_table = "inventory_stock_option"
        constraints = [
            models.UniqueConstraint(
                fields=["stock", "sub_variant"],
                name="unique_stock_option"
            )
        ]

    def __str__(self):
        return f"{self.stock.sku} - {self.sub_variant.value}"


class StockTransaction(models.Model):

    class TransactionType(models.TextChoices):
        PURCHASE = "PURCHASE", "Purchase"
        SALE = "SALE", "Sale"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )
    stock = models.ForeignKey(
        ProductStock,
        on_delete=models.PROTECT,
        related_name="transactions"
    )
    transaction_type = models.CharField(
        max_length=10,
        choices=TransactionType.choices
    )
    quantity = models.DecimalField(
        max_digits=20,
        decimal_places=8
    )
    stock_before = models.DecimalField(
        max_digits=20,
        decimal_places=8
    )
    stock_after = models.DecimalField(
        max_digits=20,
        decimal_places=8
    )
    created_by = models.ForeignKey(
        "auth.User",
        on_delete=models.PROTECT,
        related_name="stock_transactions"
    )
    remarks = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "inventory_stock_transaction"
        ordering = ["-created_at"]

        constraints = [
            models.CheckConstraint(
                condition=models.Q(quantity__gt=0),
                name="transaction_quantity_positive"
            ),
            models.CheckConstraint(
                condition=models.Q(stock_before__gte=0),
                name="transaction_stock_before_non_negative"
            ),
            models.CheckConstraint(
                condition=models.Q(stock_after__gte=0),
                name="transaction_stock_after_non_negative"
            ),
            models.CheckConstraint(
                condition=models.Q(
                    transaction_type__in=["PURCHASE", "SALE"]
                ),
                name="valid_stock_transaction_type"
            )
        ]

        indexes = [
            models.Index(fields=["stock", "-created_at"]),
            models.Index(fields=["transaction_type", "-created_at"])
        ]

    def __str__(self):
        return f"{self.stock.sku} - {self.transaction_type}"
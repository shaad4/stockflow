from decimal import Decimal

from rest_framework import serializers

from .models import ProductStock, StockTransaction


class StockMovementSerializer(serializers.Serializer):
    stock_id = serializers.UUIDField()

    quantity = serializers.DecimalField(
        max_digits=20,
        decimal_places=8,
        min_value=Decimal("0.00000001")
    )

    remarks = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=500,
        default=""
    )


class StockOptionSerializer(serializers.Serializer):
    id = serializers.UUIDField(read_only=True)

    variant = serializers.CharField(
        source="variant.name",
        read_only=True
    )

    value = serializers.CharField(read_only=True)


class ProductStockSerializer(serializers.ModelSerializer):
    options = StockOptionSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = ProductStock
        fields = (
            "id",
            "sku",
            "quantity",
            "options",
            "created_at",
            "updated_at",
        )

        read_only_fields = fields


class StockTransactionSerializer(serializers.ModelSerializer):
    sku = serializers.CharField(
        source="stock.sku",
        read_only=True
    )

    product_name = serializers.CharField(
        source="stock.product.ProductName",
        read_only=True
    )

    class Meta:
        model = StockTransaction
        fields = (
            "id",
            "stock",
            "sku",
            "product_name",
            "transaction_type",
            "quantity",
            "stock_before",
            "stock_after",
            "remarks",
            "created_by",
            "created_at",
        )

        read_only_fields = fields
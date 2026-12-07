import logging
from decimal import Decimal

from django.db import transaction
from django.db.models import F
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.products.models import Products

from .models import ProductStock, StockTransaction
from .exceptions import (
    StockNotFoundError,
    InactiveProductError,
    InsufficientStockError,
)

logger = logging.getLogger("stockflow.inventory")

@transaction.atomic
def purchase_stock(
    *,
    stock_id,
    quantity,
    created_by,
    remarks=""
):
    if quantity <= Decimal("0"):
        raise ValidationError("Quantity must be positive.")

    updated = ProductStock.objects.filter(
        id=stock_id,
        product__Active=True
    ).update(
        quantity=F("quantity") + quantity,
        updated_at=timezone.now()
    )

    if not updated:
        if not ProductStock.objects.filter(id=stock_id).exists():
            raise StockNotFoundError()

        raise InactiveProductError()

    stock = ProductStock.objects.get(id=stock_id)

    stock_after = stock.quantity
    stock_before = stock_after - quantity

    Products.objects.filter(
        id=stock.product_id
    ).update(
        TotalStock=F("TotalStock") + quantity,
        UpdatedDate=timezone.now()
    )

    stock_transaction = StockTransaction.objects.create(
        stock=stock,
        transaction_type=StockTransaction.TransactionType.PURCHASE,
        quantity=quantity,
        stock_before=stock_before,
        stock_after=stock_after,
        created_by=created_by,
        remarks=remarks
    )

    transaction.on_commit(
        lambda: logger.info(
            "Purchase successful | SKU: %s | Quantity: %s",
            stock.sku,
            quantity
        )
    )

    return stock_transaction


@transaction.atomic
def sell_stock(
    *,
    stock_id,
    quantity,
    created_by,
    remarks=""
):
    if quantity <= Decimal("0"):
        raise ValidationError("Quantity must be positive.")

    updated = ProductStock.objects.filter(
        id=stock_id,
        product__Active=True,
        quantity__gte=quantity
    ).update(
        quantity=F("quantity") - quantity,
        updated_at=timezone.now()
    )

    if not updated:
        stock = ProductStock.objects.select_related(
            "product"
        ).filter(id=stock_id).first()

        if stock is None:
            raise StockNotFoundError()

        if not stock.product.Active:
            raise InactiveProductError()

        raise InsufficientStockError()

    stock = ProductStock.objects.get(id=stock_id)

    stock_after = stock.quantity
    stock_before = stock_after + quantity

    Products.objects.filter(
        id=stock.product_id
    ).update(
        TotalStock=F("TotalStock") - quantity,
        UpdatedDate=timezone.now()
    )

    stock_transaction = StockTransaction.objects.create(
        stock=stock,
        transaction_type=StockTransaction.TransactionType.SALE,
        quantity=quantity,
        stock_before=stock_before,
        stock_after=stock_after,
        created_by=created_by,
        remarks=remarks
    )

    transaction.on_commit(
        lambda: logger.info(
            "Sale successful | SKU: %s | Quantity: %s",
            stock.sku,
            quantity
        )
    )

    return stock_transaction
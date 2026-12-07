import logging
from decimal import Decimal
from itertools import product as cartesian_product
from math import prod

from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.inventory.models import ProductStock, StockOption

from .models import Products, Variant, SubVariant
from .utils import (
    generate_product_id,
    generate_product_code,
    generate_combination_key,
)

logger = logging.getLogger("stockflow.products")

@transaction.atomic
def create_product(
    *,
    name,
    variants,
    created_user,
    image=None,
    hsn_code=None
):
    # Validate combination count
    combination_count = prod(
        len(variant["options"])
        for variant in variants
    )

    if combination_count > 1000:
        raise ValidationError(
            "Maximum 1000 stock combinations allowed."
        )

    # Create product
    product_id = generate_product_id()

    product = Products.objects.create(
        ProductID=product_id,
        ProductCode=generate_product_code(product_id),
        ProductName=name,
        ProductImage=image,
        HSNCode=hsn_code,
        CreatedUser=created_user,
        TotalStock=Decimal("0")
    )

    option_groups = []

    # Create variants and sub-variants
    for variant_data in variants:
        variant = Variant.objects.create(
            product=product,
            name=variant_data["name"]
        )

        options = SubVariant.objects.bulk_create([
            SubVariant(
                variant=variant,
                value=value
            )
            for value in variant_data["options"]
        ])

        option_groups.append(options)

    stocks = []
    stock_options = []

    # Generate stock combinations
    for index, combination in enumerate(
        cartesian_product(*option_groups),
        start=1
    ):
        stock = ProductStock(
            product=product,
            sku=f"{product.ProductCode}-{index:04d}",
            combination_key=generate_combination_key(
                [option.id for option in combination]
            ),
            quantity=Decimal("0")
        )

        stocks.append(stock)

        for option in combination:
            stock_options.append(
                StockOption(
                    stock=stock,
                    sub_variant=option
                )
            )

    # Bulk insert
    ProductStock.objects.bulk_create(stocks)
    StockOption.objects.bulk_create(stock_options)

    transaction.on_commit(
        lambda: logger.info(
            "Product created | ProductCode: %s",
            product.ProductCode
        )
    )

    return product
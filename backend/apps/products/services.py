from decimal import Decimal

from django.db import transaction

from .models import Products, Variant, SubVariant
from .utils import generate_product_id, generate_product_code


@transaction.atomic
def create_product(
    *,
    name,
    variants,
    created_user,
    image=None,
    hsn_code=None
):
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

    return product
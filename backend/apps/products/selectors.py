from .models import Products


def get_products():
    return Products.objects.prefetch_related(
        "variants__options",
        "stocks__options__variant"
    )


def get_product_by_id(product_id):
    return get_products().get(id=product_id)
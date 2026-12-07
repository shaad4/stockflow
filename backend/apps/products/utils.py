import hashlib
from django.db import transaction
from django.db.models import F

from .models import ProductIDCounter


@transaction.atomic
def generate_product_id():
    ProductIDCounter.objects.filter(pk=1).update(
        last_id=F("last_id") + 1
    )

    return ProductIDCounter.objects.get(pk=1).last_id


def generate_product_code(product_id):
    return f"PRD-{product_id}"


def generate_combination_key(option_ids):
    sorted_ids = sorted(
        str(option_id) for option_id in option_ids
    )

    raw_key = ":".join(sorted_ids)

    return hashlib.sha256(raw_key.encode()).hexdigest()
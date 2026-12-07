from .models import ProductStock, StockTransaction


def get_product_stocks(product_id):
    return ProductStock.objects.filter(
        product_id=product_id
    ).prefetch_related(
        "options__variant"
    ).order_by("sku")


def get_stock_by_id(stock_id):
    return ProductStock.objects.select_related(
        "product"
    ).prefetch_related(
        "options__variant"
    ).get(id=stock_id)


def get_transactions():
    return StockTransaction.objects.select_related(
        "stock__product",
        "created_by"
    ).order_by("-created_at")
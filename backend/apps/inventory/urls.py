from django.urls import path

from .views import (
    StockPurchaseView,
    StockSaleView,
    ProductStockListView,
    StockTransactionListView,
)


app_name = "inventory"

urlpatterns = [
    path(
        "purchase/",
        StockPurchaseView.as_view(),
        name="stock-purchase"
    ),
    path(
        "sale/",
        StockSaleView.as_view(),
        name="stock-sale"
    ),
    path(
        "stocks/<uuid:product_id>/",
        ProductStockListView.as_view(),
        name="product-stocks"
    ),
    path(
        "transactions/",
        StockTransactionListView.as_view(),
        name="stock-transactions"
    ),
]
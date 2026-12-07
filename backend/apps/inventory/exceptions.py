from rest_framework.exceptions import APIException


class StockNotFoundError(APIException):
    status_code = 404
    default_detail = "Stock combination not found."
    default_code = "stock_not_found"


class InsufficientStockError(APIException):
    status_code = 400
    default_detail = "Insufficient stock."
    default_code = "insufficient_stock"


class InactiveProductError(APIException):
    status_code = 400
    default_detail = "Product is inactive."
    default_code = "inactive_product"
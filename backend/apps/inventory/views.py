from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from .serializers import (
    StockMovementSerializer,
    ProductStockSerializer,
    StockTransactionSerializer,
)
from .services import purchase_stock, sell_stock
from .selectors import get_product_stocks, get_transactions

from common.pagination import StandardPagination

from django.shortcuts import get_object_or_404

from apps.products.models import Products


class StockPurchaseView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = StockMovementSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        transaction = purchase_stock(
            **serializer.validated_data,
            created_by=request.user
        )

        response_serializer = StockTransactionSerializer(
            transaction
        )

        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED
        )


class StockSaleView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = StockMovementSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        transaction = sell_stock(
            **serializer.validated_data,
            created_by=request.user
        )

        response_serializer = StockTransactionSerializer(
            transaction
        )

        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED
        )



class ProductStockListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, product_id):
        get_object_or_404(Products, id=product_id)

        stocks = get_product_stocks(product_id)

        paginator = StandardPagination()
        page = paginator.paginate_queryset(stocks, request)

        serializer = ProductStockSerializer(
            page,
            many=True
        )

        return paginator.get_paginated_response(
            serializer.data
        )


class StockTransactionListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        transactions = get_transactions()

        paginator = StandardPagination()
        page = paginator.paginate_queryset(
            transactions,
            request
        )

        serializer = StockTransactionSerializer(
            page,
            many=True
        )

        return paginator.get_paginated_response(
            serializer.data
        )
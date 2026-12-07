from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from rest_framework import status

from .serializers import ProductCreateSerializer, ProductSerializer
from common.pagination import StandardPagination
from .services import create_product
from .selectors import get_products, get_product_by_id


class ProductListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        products = get_products()

        paginator = StandardPagination()

        page = paginator.paginate_queryset(products, request)

        serializer = ProductSerializer(
            page,
            many=True,
            context={"request": request}
        )

        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        serializer = ProductCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        product = create_product(
            **serializer.validated_data,
            created_user=request.user
        )

        product = get_product_by_id(product.id)

        response_serializer = ProductSerializer(
            product,
            context={"request": request}
        )

        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED
        )
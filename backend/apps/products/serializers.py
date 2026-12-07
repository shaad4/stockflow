from rest_framework import serializers

from .models import Products, Variant, SubVariant


class VariantInputSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100)

    options = serializers.ListField(
        child=serializers.CharField(max_length=100),
        allow_empty=False
    )

    def validate_options(self, value):
        normalized = [option.casefold() for option in value]

        if len(normalized) != len(set(normalized)):
            raise serializers.ValidationError(
                "Duplicate options are not allowed."
            )

        return value


class ProductCreateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=255)

    image = serializers.ImageField(
        required=False,
        allow_null=True
    )

    hsn_code = serializers.CharField(
        max_length=255,
        required=False,
        allow_blank=True
    )

    variants = VariantInputSerializer(
        many=True,
        allow_empty=False
    )

    def validate_variants(self, value):
        names = [
            variant["name"].casefold()
            for variant in value
        ]

        if len(names) != len(set(names)):
            raise serializers.ValidationError(
                "Duplicate variant names are not allowed."
            )

        return value

class SubVariantSerializer(serializers.ModelSerializer):

    class Meta:
        model = SubVariant
        fields = ("id", "value")

class VariantSerializer(serializers.ModelSerializer):
    options = SubVariantSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = Variant
        fields = ("id", "name", "options")

class ProductSerializer(serializers.ModelSerializer):
    variants = VariantSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = Products
        fields = (
            "id",
            "ProductID",
            "ProductCode",
            "ProductName",
            "ProductImage",
            "HSNCode",
            "TotalStock",
            "IsFavourite",
            "Active",
            "CreatedDate",
            "UpdatedDate",
            "variants",
        )
        read_only_fields = fields
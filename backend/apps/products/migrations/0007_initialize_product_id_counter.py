from django.db import migrations
from django.db.models import Max


def initialize_product_id_counter(apps, schema_editor):
    database = schema_editor.connection.alias
    products = apps.get_model("products", "Products").objects.using(database)
    counters = apps.get_model("products", "ProductIDCounter").objects.using(database)
    highest_id = products.aggregate(highest=Max("ProductID"))["highest"]
    counters.get_or_create(pk=1, defaults={"last_id": max(1000, highest_id or 0)})


class Migration(migrations.Migration):
    dependencies = [("products", "0006_productidcounter_and_more")]
    operations = [
        migrations.RunPython(initialize_product_id_counter, migrations.RunPython.noop)
    ]

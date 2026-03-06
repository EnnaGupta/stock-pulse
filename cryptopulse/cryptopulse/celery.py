import os
from celery import Celery
from celery.schedules import crontab

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "cryptopulse.settings")

app = Celery("cryptopulse")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()

# Celery Beat Schedule - runs periodic tasks
app.conf.beat_schedule = {
    # Check price alerts every 30 seconds
    "check-price-alerts": {
        "task": "alerts.tasks.check_price_alerts",
        "schedule": 30.0,  # Every 30 seconds
    },
    # Broadcast live stock prices every 60 seconds
    "broadcast-stock-prices": {
        "task": "alerts.tasks.broadcast_stock_prices",
        "schedule": 60.0,  # Every 60 seconds
    },
}
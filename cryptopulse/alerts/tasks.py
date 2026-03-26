from celery import shared_task
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync


@shared_task
def send_price_alert(user_id, message):
    """Send a single alert to a user."""
    channel_layer = get_channel_layer()

    async_to_sync(channel_layer.group_send)(
        f"user_{user_id}",
        {
            "type": "send_alert",
            "message": message
        }
    )


@shared_task
def check_price_alerts():
    """
    Periodic task to check all active alerts against current prices.
    Runs every 30 seconds via Celery Beat.
    """
    from .services import check_and_trigger_alerts
    triggered = check_and_trigger_alerts()
    return f"Checked alerts. Triggered: {len(triggered)}"


@shared_task
def broadcast_stock_prices():
    """
    Broadcast current stock prices to ALL connected users.
    Runs every 60 seconds via Celery Beat.
    No alert creation required - all connected users receive updates.
    """
    from .services import get_stock_prices, POPULAR_STOCKS
    channel_layer = get_channel_layer()

    # Get prices for popular stocks
    prices = get_stock_prices(POPULAR_STOCKS)  # All popular stocks

    if not prices:
        return "No prices fetched"

    # Broadcast each stock price to all connected users
    for symbol, data in prices.items():
        alert_type = "bullish" if data["change_24h"] >= 0 else "bearish"

        async_to_sync(channel_layer.group_send)(
            "stock_prices_broadcast",
            {
                "type": "send_alert",
                "message": {
                    "symbol": symbol,
                    "name": data.get("name", symbol),
                    "message": f"{symbol} is now ${data['price']:,.2f}",
                    "price": data["price"],
                    "change": data["change_24h"],
                    "type": alert_type,
                    "is_live_update": True,
                    # Technical indicators
                    "rsi": data.get("rsi"),
                    "sma_20": data.get("sma_20"),
                    "sma_50": data.get("sma_50"),
                    "volume_ratio": data.get("volume_ratio"),
                    "signal": data.get("signal"),
                    "analysis": data.get("analysis"),
                }
            }
        )

    return f"Broadcast {len(prices)} stock prices to all connected users"
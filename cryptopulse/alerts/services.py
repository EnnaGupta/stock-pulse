import yfinance as yf
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from .models import Alert

# Popular stocks for quick reference
POPULAR_STOCKS = [
    "AAPL",   # Apple
    "MSFT",   # Microsoft
    "GOOGL",  # Google
    "AMZN",   # Amazon
    "NVDA",   # NVIDIA
    "META",   # Meta
    "TSLA",   # Tesla
    "JPM",    # JPMorgan
    "V",      # Visa
    "JNJ",    # Johnson & Johnson
    "WMT",    # Walmart
    "PG",     # Procter & Gamble
    "HD",     # Home Depot
    "BAC",    # Bank of America
    "DIS",    # Disney
]


def get_stock_prices(symbols=None):
    """
    Fetch current stock prices from Yahoo Finance.
    Returns dict: {symbol: {price, change_24h, name}}
    """
    if symbols is None:
        symbols = POPULAR_STOCKS

    # Ensure symbols are uppercase
    symbols = [s.upper() for s in symbols]

    try:
        # Fetch data for all symbols at once
        tickers = yf.Tickers(" ".join(symbols))
        prices = {}

        for symbol in symbols:
            try:
                ticker = tickers.tickers.get(symbol)
                if ticker is None:
                    continue

                info = ticker.fast_info
                history = ticker.history(period="2d")

                if len(history) >= 2:
                    current_price = history['Close'].iloc[-1]
                    prev_price = history['Close'].iloc[-2]
                    change_pct = ((current_price - prev_price) / prev_price) * 100
                elif len(history) == 1:
                    current_price = history['Close'].iloc[-1]
                    change_pct = 0
                else:
                    continue

                prices[symbol] = {
                    "price": round(current_price, 2),
                    "change_24h": round(change_pct, 2),
                    "name": getattr(info, 'longName', symbol) if hasattr(info, 'longName') else symbol
                }
            except Exception as e:
                print(f"Error fetching {symbol}: {e}")
                continue

        return prices
    except Exception as e:
        print(f"Error fetching stock prices: {e}")
        return {}


def check_and_trigger_alerts():
    """
    Check all active alerts against current stock prices and trigger if conditions are met.
    """
    # Get all active alerts
    active_alerts = Alert.objects.filter(is_active=True).select_related('user')

    if not active_alerts.exists():
        return []

    # Get unique symbols from alerts
    symbols = set(alert.symbol.upper() for alert in active_alerts)

    # Fetch current prices
    prices = get_stock_prices(list(symbols))

    if not prices:
        return []

    triggered = []
    channel_layer = get_channel_layer()

    for alert in active_alerts:
        symbol = alert.symbol.upper()
        if symbol not in prices:
            continue

        current_price = prices[symbol]["price"]
        change_24h = prices[symbol]["change_24h"]
        stock_name = prices[symbol].get("name", symbol)
        threshold = float(alert.threshold)

        # Check condition
        should_trigger = False
        if alert.condition == ">" and current_price > threshold:
            should_trigger = True
            message = f"{stock_name} ({symbol}) is above ${threshold:,.2f}"
        elif alert.condition == "<" and current_price < threshold:
            should_trigger = True
            message = f"{stock_name} ({symbol}) is below ${threshold:,.2f}"

        if should_trigger:
            # Determine alert type based on price change
            alert_type = "bullish" if change_24h >= 0 else "bearish"

            # Send alert via WebSocket
            async_to_sync(channel_layer.group_send)(
                f"user_{alert.user.id}",
                {
                    "type": "send_alert",
                    "message": {
                        "symbol": symbol,
                        "name": stock_name,
                        "message": message,
                        "price": current_price,
                        "change": change_24h,
                        "type": alert_type,
                        "alert_id": alert.id
                    }
                }
            )

            # Deactivate one-time alert
            alert.is_active = False
            alert.save()

            triggered.append(alert)

    return triggered


def send_price_update(user_id, symbol, price, change, name=None):
    """
    Send a stock price update to a specific user.
    """
    channel_layer = get_channel_layer()
    alert_type = "bullish" if change >= 0 else "bearish"

    async_to_sync(channel_layer.group_send)(
        f"user_{user_id}",
        {
            "type": "send_alert",
            "message": {
                "symbol": symbol,
                "name": name or symbol,
                "message": f"{symbol} is now ${price:,.2f}",
                "price": price,
                "change": change,
                "type": alert_type
            }
        }
    )

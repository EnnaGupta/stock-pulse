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


def calculate_rsi(prices, period=14):
    """Calculate Relative Strength Index."""
    if len(prices) < period + 1:
        return None

    deltas = prices.diff()
    gains = deltas.where(deltas > 0, 0)
    losses = (-deltas).where(deltas < 0, 0)

    avg_gain = gains.rolling(window=period).mean()
    avg_loss = losses.rolling(window=period).mean()

    rs = avg_gain / avg_loss
    rsi = 100 - (100 / (1 + rs))

    return rsi.iloc[-1] if not rsi.empty else None


def calculate_sma(prices, period):
    """Calculate Simple Moving Average."""
    if len(prices) < period:
        return None
    return prices.rolling(window=period).mean().iloc[-1]


def get_stock_prices(symbols=None):
    """
    Fetch current stock prices from Yahoo Finance with technical indicators.
    Returns dict: {symbol: {price, change_24h, name, rsi, sma_20, sma_50, volume_ratio, signal, analysis}}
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
                # Fetch 60 days of data for technical analysis
                history = ticker.history(period="3mo")

                if len(history) < 2:
                    continue

                current_price = history['Close'].iloc[-1]
                prev_price = history['Close'].iloc[-2]
                change_pct = ((current_price - prev_price) / prev_price) * 100

                # Calculate technical indicators
                rsi = calculate_rsi(history['Close'])
                sma_20 = calculate_sma(history['Close'], 20)
                sma_50 = calculate_sma(history['Close'], 50)

                # Volume analysis - compare today's volume to 20-day average
                avg_volume = history['Volume'].rolling(window=20).mean().iloc[-1]
                current_volume = history['Volume'].iloc[-1]
                volume_ratio = (current_volume / avg_volume) if avg_volume > 0 else 1

                # Generate signal and analysis
                signal, analysis = generate_recommendation(
                    current_price, change_pct, rsi, sma_20, sma_50, volume_ratio
                )

                prices[symbol] = {
                    "price": round(current_price, 2),
                    "change_24h": round(change_pct, 2),
                    "name": getattr(info, 'longName', symbol) if hasattr(info, 'longName') else symbol,
                    "rsi": round(rsi, 1) if rsi else None,
                    "sma_20": round(sma_20, 2) if sma_20 else None,
                    "sma_50": round(sma_50, 2) if sma_50 else None,
                    "volume_ratio": round(volume_ratio, 2),
                    "signal": signal,
                    "analysis": analysis,
                }
            except Exception as e:
                print(f"Error fetching {symbol}: {e}")
                continue

        return prices
    except Exception as e:
        print(f"Error fetching stock prices: {e}")
        return {}


def generate_recommendation(price, change_24h, rsi, sma_20, sma_50, volume_ratio):
    """
    Generate buy/sell recommendation based on multiple technical indicators.
    Returns (signal, analysis_dict)
    """
    score = 0
    factors = []

    # RSI Analysis (0-100 scale)
    if rsi is not None:
        if rsi < 30:
            score += 2
            factors.append({"indicator": "RSI", "value": rsi, "signal": "Oversold", "bullish": True})
        elif rsi < 40:
            score += 1
            factors.append({"indicator": "RSI", "value": rsi, "signal": "Near oversold", "bullish": True})
        elif rsi > 70:
            score -= 2
            factors.append({"indicator": "RSI", "value": rsi, "signal": "Overbought", "bullish": False})
        elif rsi > 60:
            score -= 1
            factors.append({"indicator": "RSI", "value": rsi, "signal": "Near overbought", "bullish": False})
        else:
            factors.append({"indicator": "RSI", "value": rsi, "signal": "Neutral", "bullish": None})

    # Moving Average Analysis
    if sma_20 is not None and sma_50 is not None:
        if price > sma_20 > sma_50:
            score += 2
            factors.append({"indicator": "Trend", "value": "Uptrend", "signal": "Price > SMA20 > SMA50", "bullish": True})
        elif price > sma_20:
            score += 1
            factors.append({"indicator": "Trend", "value": "Bullish", "signal": "Price above SMA20", "bullish": True})
        elif price < sma_20 < sma_50:
            score -= 2
            factors.append({"indicator": "Trend", "value": "Downtrend", "signal": "Price < SMA20 < SMA50", "bullish": False})
        elif price < sma_20:
            score -= 1
            factors.append({"indicator": "Trend", "value": "Bearish", "signal": "Price below SMA20", "bullish": False})

    # Momentum (24h change)
    if change_24h >= 3:
        score += 2
        factors.append({"indicator": "Momentum", "value": f"{change_24h:+.2f}%", "signal": "Strong upward", "bullish": True})
    elif change_24h >= 1:
        score += 1
        factors.append({"indicator": "Momentum", "value": f"{change_24h:+.2f}%", "signal": "Positive", "bullish": True})
    elif change_24h <= -3:
        score -= 2
        factors.append({"indicator": "Momentum", "value": f"{change_24h:+.2f}%", "signal": "Strong downward", "bullish": False})
    elif change_24h <= -1:
        score -= 1
        factors.append({"indicator": "Momentum", "value": f"{change_24h:+.2f}%", "signal": "Negative", "bullish": False})
    else:
        factors.append({"indicator": "Momentum", "value": f"{change_24h:+.2f}%", "signal": "Flat", "bullish": None})

    # Volume Analysis
    if volume_ratio > 1.5:
        factors.append({"indicator": "Volume", "value": f"{volume_ratio:.1f}x avg", "signal": "High interest", "bullish": None})
    elif volume_ratio < 0.5:
        factors.append({"indicator": "Volume", "value": f"{volume_ratio:.1f}x avg", "signal": "Low interest", "bullish": None})

    # Determine final signal
    if score >= 4:
        signal = "STRONG BUY"
    elif score >= 2:
        signal = "BUY"
    elif score >= -1:
        signal = "HOLD"
    elif score >= -3:
        signal = "SELL"
    else:
        signal = "STRONG SELL"

    analysis = {
        "score": score,
        "factors": factors,
    }

    return signal, analysis


def check_and_trigger_alerts():
    """
    Check all active alerts against current stock prices and trigger if conditions are met.
    """
    from django.db import transaction

    # Get all active alerts with lock to prevent race conditions
    with transaction.atomic():
        active_alerts = list(Alert.objects.filter(is_active=True).select_related('user').select_for_update())

    if not active_alerts:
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

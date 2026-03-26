import numpy as np
import pandas as pd
import yfinance as yf
from sklearn.preprocessing import MinMaxScaler
from datetime import datetime, timedelta
import os
import json

# Lazy import TensorFlow to avoid loading it unnecessarily
_model_cache = {}
MAX_CACHE_SIZE = 20  # Maximum number of models to keep in cache


def _limit_cache():
    """Remove oldest cached models if cache exceeds limit."""
    while len(_model_cache) > MAX_CACHE_SIZE:
        oldest_key = next(iter(_model_cache))
        del _model_cache[oldest_key]


def get_tensorflow():
    """Lazy load TensorFlow."""
    import tensorflow as tf
    return tf


def create_lstm_model(input_shape):
    """Create LSTM model architecture."""
    tf = get_tensorflow()
    from tensorflow.keras.models import Sequential
    from tensorflow.keras.layers import LSTM, Dense, Dropout

    model = Sequential([
        LSTM(units=50, return_sequences=True, input_shape=input_shape),
        Dropout(0.2),
        LSTM(units=50, return_sequences=True),
        Dropout(0.2),
        LSTM(units=50, return_sequences=False),
        Dropout(0.2),
        Dense(units=25),
        Dense(units=1)
    ])

    model.compile(optimizer='adam', loss='mean_squared_error')
    return model


def prepare_data(df, look_back=365):
    """Prepare data for LSTM model."""
    scaler = MinMaxScaler(feature_range=(0, 1))
    scaled_data = scaler.fit_transform(df['Close'].values.reshape(-1, 1))

    X, y = [], []
    for i in range(look_back, len(scaled_data)):
        X.append(scaled_data[i - look_back:i, 0])
        y.append(scaled_data[i, 0])

    X, y = np.array(X), np.array(y)
    X = np.reshape(X, (X.shape[0], X.shape[1], 1))

    return X, y, scaler


def get_stock_prediction(symbol, days_to_predict=30):
    """
    Get stock price prediction using LSTM.

    Args:
        symbol: Stock symbol (e.g., 'AAPL')
        days_to_predict: Number of days to predict into the future

    Returns:
        dict with historical data, predictions, and metrics
    """
    try:
        # Fetch historical data (3 years for training with 1-year look-back)
        end_date = datetime.now()
        start_date = end_date - timedelta(days=1095)

        ticker = yf.Ticker(symbol)
        df = ticker.history(start=start_date, end=end_date)

        if df.empty or len(df) < 400:
            return {"error": f"Insufficient data for {symbol}. Need at least 2 years of history."}

        # Prepare data with 1-year look-back period
        look_back = 365
        X, y, scaler = prepare_data(df, look_back)

        # Split into train/test (80/20)
        train_size = int(len(X) * 0.8)
        X_train, X_test = X[:train_size], X[train_size:]
        y_train, y_test = y[:train_size], y[train_size:]

        # Check if model is cached
        cache_key = f"{symbol}_model"
        if cache_key in _model_cache:
            model = _model_cache[cache_key]
        else:
            # Create and train model
            model = create_lstm_model((X_train.shape[1], 1))
            model.fit(X_train, y_train, batch_size=32, epochs=25, verbose=0)
            _model_cache[cache_key] = model
            _limit_cache()  # Ensure cache doesn't grow indefinitely

        # Make predictions on test data
        test_predictions = model.predict(X_test, verbose=0)
        test_predictions = scaler.inverse_transform(test_predictions)
        y_test_actual = scaler.inverse_transform(y_test.reshape(-1, 1))

        # Calculate metrics
        mse = np.mean((test_predictions - y_test_actual) ** 2)
        rmse = np.sqrt(mse)
        mae = np.mean(np.abs(test_predictions - y_test_actual))

        # Predict future prices
        last_sequence = X[-1]
        future_predictions = []

        for _ in range(days_to_predict):
            next_pred = model.predict(last_sequence.reshape(1, look_back, 1), verbose=0)
            future_predictions.append(next_pred[0, 0])
            # Shift sequence and add prediction
            last_sequence = np.roll(last_sequence, -1)
            last_sequence[-1] = next_pred[0, 0]

        # Inverse transform future predictions
        future_predictions = scaler.inverse_transform(
            np.array(future_predictions).reshape(-1, 1)
        ).flatten()

        # Prepare response data
        historical_dates = df.index[-90:].strftime('%Y-%m-%d').tolist()
        historical_prices = df['Close'].values[-90:].tolist()

        future_dates = [
            (datetime.now() + timedelta(days=i + 1)).strftime('%Y-%m-%d')
            for i in range(days_to_predict)
        ]

        # Calculate prediction trend
        current_price = historical_prices[-1]
        predicted_price = future_predictions[-1]
        price_change = ((predicted_price - current_price) / current_price) * 100

        if price_change > 5:
            trend = "STRONG_BULLISH"
        elif price_change > 2:
            trend = "BULLISH"
        elif price_change > -2:
            trend = "NEUTRAL"
        elif price_change > -5:
            trend = "BEARISH"
        else:
            trend = "STRONG_BEARISH"

        return {
            "symbol": symbol,
            "current_price": round(current_price, 2),
            "predicted_price_30d": round(predicted_price, 2),
            "price_change_percent": round(price_change, 2),
            "trend": trend,
            "metrics": {
                "rmse": round(rmse, 2),
                "mae": round(mae, 2),
                "mse": round(mse, 2),
            },
            "historical": {
                "dates": historical_dates,
                "prices": [round(p, 2) for p in historical_prices],
            },
            "predictions": {
                "dates": future_dates,
                "prices": [round(p, 2) for p in future_predictions.tolist()],
            },
            "model_info": {
                "type": "LSTM",
                "look_back_days": look_back,
                "training_epochs": 25,
                "architecture": "3-layer LSTM with Dropout",
            }
        }

    except Exception as e:
        return {"error": str(e), "symbol": symbol}


def get_batch_predictions(symbols, days_to_predict=30):
    """Get predictions for multiple symbols."""
    results = {}
    for symbol in symbols:
        results[symbol] = get_stock_prediction(symbol, days_to_predict)
    return results

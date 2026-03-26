from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from .models import Alert, Watchlist
from .serializers import AlertSerializer, UserRegistrationSerializer, WatchlistSerializer
from .ml_predictor import get_stock_prediction, get_batch_predictions
from .services import POPULAR_STOCKS, get_stock_prices
from .news_service import get_stock_news, get_combined_news


@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    """Register a new user."""
    serializer = UserRegistrationSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(
            {"message": "User registered successfully"},
            status=status.HTTP_201_CREATED
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def predict_stock(request, symbol):
    """Get LSTM prediction for a single stock."""
    try:
        days = int(request.query_params.get('days', 30))
        days = max(1, min(days, 90))  # Clamp between 1-90 days
    except (ValueError, TypeError):
        days = 30
    result = get_stock_prediction(symbol.upper(), days_to_predict=days)
    return Response(result)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def predict_multiple_stocks(request):
    """Get predictions for multiple stocks."""
    symbols = request.query_params.get('symbols', '')
    if symbols:
        symbol_list = [s.strip().upper() for s in symbols.split(',')]
    else:
        symbol_list = POPULAR_STOCKS[:5]  # Default to top 5 stocks

    try:
        days = int(request.query_params.get('days', 30))
        days = max(1, min(days, 90))  # Clamp between 1-90 days
    except (ValueError, TypeError):
        days = 30
    results = get_batch_predictions(symbol_list, days_to_predict=days)
    return Response(results)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def available_stocks(request):
    """Get list of available stocks for prediction."""
    return Response({
        'stocks': POPULAR_STOCKS,
        'count': len(POPULAR_STOCKS)
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def stock_news(request, symbol):
    """Get news for a specific stock."""
    limit = int(request.query_params.get('limit', 10))
    limit = max(1, min(limit, 20))
    news = get_stock_news(symbol.upper(), limit=limit)
    return Response({
        'symbol': symbol.upper(),
        'news': news,
        'count': len(news)
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def market_news(request):
    """Get combined news for multiple stocks or market news."""
    symbols = request.query_params.get('symbols', '')
    limit = int(request.query_params.get('limit', 15))
    limit = max(1, min(limit, 30))

    if symbols:
        symbol_list = [s.strip().upper() for s in symbols.split(',')]
    else:
        symbol_list = POPULAR_STOCKS[:5]

    news = get_combined_news(symbol_list, limit=limit)
    return Response({
        'news': news,
        'count': len(news)
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def compare_stocks(request):
    """Compare multiple stocks side by side."""
    symbols = request.query_params.get('symbols', '')
    if not symbols:
        return Response(
            {"error": "Please provide symbols to compare (comma-separated)"},
            status=status.HTTP_400_BAD_REQUEST
        )

    symbol_list = [s.strip().upper() for s in symbols.split(',')]
    if len(symbol_list) < 2:
        return Response(
            {"error": "Please provide at least 2 symbols to compare"},
            status=status.HTTP_400_BAD_REQUEST
        )
    if len(symbol_list) > 5:
        return Response(
            {"error": "Maximum 5 stocks can be compared at once"},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Get current prices and analysis
    prices = get_stock_prices(symbol_list)

    # Get predictions for each stock
    predictions = {}
    for symbol in symbol_list:
        pred = get_stock_prediction(symbol, days_to_predict=30)
        if "error" not in pred:
            predictions[symbol] = {
                "current_price": pred.get("current_price"),
                "predicted_price": pred.get("predicted_price_30d"),
                "change_percent": pred.get("price_change_percent"),
                "trend": pred.get("trend"),
            }

    comparison = []
    for symbol in symbol_list:
        stock_data = prices.get(symbol, {})
        pred_data = predictions.get(symbol, {})
        comparison.append({
            "symbol": symbol,
            "name": stock_data.get("name", symbol),
            "current_price": stock_data.get("price"),
            "change_24h": stock_data.get("change_24h"),
            "rsi": stock_data.get("rsi"),
            "sma_20": stock_data.get("sma_20"),
            "sma_50": stock_data.get("sma_50"),
            "volume_ratio": stock_data.get("volume_ratio"),
            "signal": stock_data.get("signal"),
            "predicted_price": pred_data.get("predicted_price"),
            "predicted_change": pred_data.get("change_percent"),
            "trend": pred_data.get("trend"),
        })

    return Response({
        "stocks": comparison,
        "count": len(comparison)
    })


class AlertViewSet(viewsets.ModelViewSet):
    serializer_class = AlertSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Alert.objects.filter(user=self.request.user).order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class WatchlistViewSet(viewsets.ModelViewSet):
    serializer_class = WatchlistSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Watchlist.objects.filter(user=self.request.user).order_by('-added_at')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def create(self, request, *args, **kwargs):
        symbol = request.data.get('symbol', '').upper()
        if Watchlist.objects.filter(user=request.user, symbol=symbol).exists():
            return Response(
                {"error": "Stock already in watchlist"},
                status=status.HTTP_400_BAD_REQUEST
            )
        return super().create(request, *args, **kwargs)

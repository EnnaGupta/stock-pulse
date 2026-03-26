from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    AlertViewSet, WatchlistViewSet, predict_stock, predict_multiple_stocks,
    available_stocks, register_user, stock_news, market_news, compare_stocks
)

router = DefaultRouter()
router.register(r'alerts', AlertViewSet, basename='alert')
router.register(r'watchlist', WatchlistViewSet, basename='watchlist')

urlpatterns = [
    path('', include(router.urls)),
    path('register/', register_user, name='register'),
    path('predictions/<str:symbol>/', predict_stock, name='predict-stock'),
    path('predictions/', predict_multiple_stocks, name='predict-multiple'),
    path('stocks/', available_stocks, name='available-stocks'),
    path('news/<str:symbol>/', stock_news, name='stock-news'),
    path('news/', market_news, name='market-news'),
    path('compare/', compare_stocks, name='compare-stocks'),
]

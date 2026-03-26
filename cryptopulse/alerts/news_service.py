import yfinance as yf
from datetime import datetime
import logging

logger = logging.getLogger(__name__)


def get_stock_news(symbol, limit=10):
    """
    Fetch news for a specific stock using yfinance.

    Args:
        symbol: Stock symbol (e.g., 'AAPL')
        limit: Maximum number of news items to return

    Returns:
        List of news articles
    """
    try:
        ticker = yf.Ticker(symbol)
        news = ticker.news

        if not news:
            return []

        articles = []
        for item in news[:limit]:
            articles.append({
                "title": item.get("title", ""),
                "publisher": item.get("publisher", ""),
                "link": item.get("link", ""),
                "published": datetime.fromtimestamp(
                    item.get("providerPublishTime", 0)
                ).strftime("%Y-%m-%d %H:%M") if item.get("providerPublishTime") else "",
                "type": item.get("type", ""),
                "thumbnail": item.get("thumbnail", {}).get("resolutions", [{}])[0].get("url", "") if item.get("thumbnail") else "",
                "related_tickers": item.get("relatedTickers", []),
            })

        return articles

    except Exception as e:
        logger.error(f"Failed to fetch news for {symbol}: {e}")
        return []


def get_market_news(symbols=None, limit=20):
    """
    Fetch news for multiple stocks or general market news.

    Args:
        symbols: List of stock symbols (defaults to major indices)
        limit: Maximum number of news items per symbol

    Returns:
        Dict of news by symbol
    """
    if symbols is None:
        symbols = ["SPY", "QQQ", "DIA"]  # Major ETFs for market news

    all_news = {}
    seen_titles = set()

    for symbol in symbols:
        news = get_stock_news(symbol, limit=limit // len(symbols))
        # Deduplicate news across symbols
        unique_news = []
        for article in news:
            if article["title"] not in seen_titles:
                seen_titles.add(article["title"])
                unique_news.append(article)
        all_news[symbol] = unique_news

    return all_news


def get_combined_news(symbols, limit=15):
    """
    Get combined and deduplicated news for multiple stocks.

    Args:
        symbols: List of stock symbols
        limit: Maximum total news items

    Returns:
        List of unique news articles sorted by date
    """
    all_articles = []
    seen_titles = set()

    for symbol in symbols:
        news = get_stock_news(symbol, limit=10)
        for article in news:
            if article["title"] not in seen_titles:
                seen_titles.add(article["title"])
                article["symbol"] = symbol
                all_articles.append(article)

    # Sort by published date (newest first)
    all_articles.sort(key=lambda x: x.get("published", ""), reverse=True)

    return all_articles[:limit]

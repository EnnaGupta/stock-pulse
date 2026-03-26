import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import useWebSocket from "../hooks/useWebSocket";
import { useAlertStore } from "../store/useAlertStore";
import { useAuthStore } from "../store/useAuthStore";
import Sidebar from "../components/Sidebar";
import api from "../api/axios";
import "./Dashboard.css";

export default function Dashboard() {
  const [watchlist, setWatchlist] = useState([]);
  const { connectionStatus } = useWebSocket();
  const livePrices = useAlertStore((state) => state.livePrices);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  useEffect(() => {
    fetchWatchlist();
  }, []);

  const fetchWatchlist = async () => {
    try {
      const response = await api.get("/api/watchlist/");
      setWatchlist(response.data || []);
    } catch (err) {
      console.error("Failed to fetch watchlist:", err);
    }
  };

  const removeFromWatchlist = async (id) => {
    try {
      await api.delete(`/api/watchlist/${id}/`);
      setWatchlist(watchlist.filter((item) => item.id !== id));
    } catch (err) {
      console.error("Failed to remove from watchlist:", err);
    }
  };

  const toggleWatchlist = async (symbol) => {
    const existing = watchlist.find((item) => item.symbol === symbol);
    if (existing) {
      await removeFromWatchlist(existing.id);
    } else {
      try {
        const response = await api.post("/api/watchlist/", { symbol: symbol.toUpperCase() });
        setWatchlist([...watchlist, response.data]);
      } catch (err) {
        console.error("Failed to add to watchlist:", err);
      }
    }
  };

  const isInWatchlist = (symbol) => {
    return watchlist.some((item) => item.symbol === symbol);
  };

  const handleSelectWatchlistStock = (symbol) => {
    navigate(`/predictions?symbol=${symbol}`);
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const getStatusColor = () => {
    switch (connectionStatus) {
      case "connected":
        return "status-connected";
      case "connecting":
        return "status-connecting";
      default:
        return "status-disconnected";
    }
  };

  const getStatusText = () => {
    switch (connectionStatus) {
      case "connected":
        return "Live";
      case "connecting":
        return "Connecting...";
      case "error":
        return "Error";
      default:
        return "Disconnected";
    }
  };

  // Get signal class for styling
  const getSignalClass = (signal) => {
    switch (signal) {
      case "STRONG BUY":
        return "signal-strong-buy";
      case "BUY":
        return "signal-buy";
      case "HOLD":
        return "signal-hold";
      case "SELL":
        return "signal-sell";
      case "STRONG SELL":
        return "signal-strong-sell";
      default:
        return "signal-hold";
    }
  };

  // Get RSI status
  const getRsiStatus = (rsi) => {
    if (!rsi) return { text: "N/A", class: "" };
    if (rsi < 30) return { text: "Oversold", class: "rsi-oversold" };
    if (rsi < 40) return { text: "Low", class: "rsi-low" };
    if (rsi > 70) return { text: "Overbought", class: "rsi-overbought" };
    if (rsi > 60) return { text: "High", class: "rsi-high" };
    return { text: "Neutral", class: "rsi-neutral" };
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    return new Date(timestamp).toLocaleTimeString();
  };

  const pricesList = Object.values(livePrices).sort((a, b) => b.change - a.change);

  return (
    <div className="dashboard-layout">
      <Sidebar
        watchlist={watchlist}
        onSelectWatchlistStock={handleSelectWatchlistStock}
      />
      <div className="dashboard-container">
        <header className="dashboard-header">
          <div className="header-left">
            <h1>Dashboard</h1>
            <div className={`connection-status ${getStatusColor()}`}>
              <span className="status-dot"></span>
              <span className="status-text">{getStatusText()}</span>
            </div>
          </div>
          <div className="header-right">
            <button className="logout-button" onClick={handleLogout}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              Logout
            </button>
          </div>
        </header>

        <main className="dashboard-main">
        {/* Live Prices Section */}
        <section className="live-prices-section">
          <div className="section-header">
            <h2>Live Stock Prices</h2>
            <span className="update-info">Updates every 60s</span>
          </div>

          {pricesList.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M3 3v18h18" />
                  <path d="M18 9l-5 5-2-2-4 4" />
                </svg>
              </div>
              <h3>Loading stock prices...</h3>
              <p>Live data will appear shortly</p>
              {connectionStatus === "connected" && (
                <div className="pulse-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              )}
            </div>
          ) : (
            <div className="prices-grid">
              {pricesList.map((stock) => {
                const signalClass = getSignalClass(stock.signal);
                const rsiStatus = getRsiStatus(stock.rsi);
                return (
                  <div key={stock.symbol} className="stock-card">
                    <div className="stock-header">
                      <div className="stock-info">
                        <span className="stock-symbol">{stock.symbol}</span>
                        <span className="stock-name">{stock.name}</span>
                      </div>
                      <div className="stock-actions">
                        <button
                          className={`watchlist-heart ${isInWatchlist(stock.symbol) ? "active" : ""}`}
                          onClick={() => toggleWatchlist(stock.symbol)}
                          title={isInWatchlist(stock.symbol) ? "Remove from watchlist" : "Add to watchlist"}
                        >
                          <svg viewBox="0 0 24 24" fill={isInWatchlist(stock.symbol) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                          </svg>
                        </button>
                        <div className={`recommendation ${signalClass}`}>
                          {stock.signal || "HOLD"}
                        </div>
                      </div>
                    </div>
                    <div className="stock-price">
                      <span className="price-value">${stock.price?.toLocaleString()}</span>
                      <span className={`price-change ${stock.change >= 0 ? "positive" : "negative"}`}>
                        {stock.change >= 0 ? "+" : ""}{stock.change?.toFixed(2)}%
                        {stock.change >= 0 ? (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="18 15 12 9 6 15" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="6 9 12 15 18 9" />
                          </svg>
                        )}
                      </span>
                    </div>

                    {/* Technical Indicators */}
                    <div className="stock-indicators">
                      <div className="indicator">
                        <span className="indicator-label">RSI</span>
                        <span className={`indicator-value ${rsiStatus.class}`}>
                          {stock.rsi ?? "—"}
                        </span>
                      </div>
                      <div className="indicator">
                        <span className="indicator-label">SMA20</span>
                        <span className={`indicator-value ${stock.price > stock.sma_20 ? "positive" : "negative"}`}>
                          ${stock.sma_20?.toLocaleString() ?? "—"}
                        </span>
                      </div>
                      <div className="indicator">
                        <span className="indicator-label">Vol</span>
                        <span className={`indicator-value ${stock.volume_ratio > 1 ? "high-vol" : ""}`}>
                          {stock.volume_ratio ? `${stock.volume_ratio}x` : "—"}
                        </span>
                      </div>
                    </div>

                    {/* Analysis Factors */}
                    {stock.analysis?.factors && (
                      <div className="stock-analysis">
                        {stock.analysis.factors.slice(0, 3).map((factor, idx) => (
                          <span
                            key={idx}
                            className={`analysis-tag ${factor.bullish === true ? "bullish" : factor.bullish === false ? "bearish" : "neutral"}`}
                          >
                            {factor.indicator}: {factor.signal}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* <div className="stock-footer">
                      <span className="rec-description">
                        Score: {stock.analysis?.score ?? 0}
                      </span>
                      <span className="update-time">{formatTime(stock.updatedAt)}</span>
                    </div> */}
                  </div>
                );
              })}
            </div>
          )}
        </section>

      </main>
      </div>
    </div>
  );
}

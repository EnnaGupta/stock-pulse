import { useNavigate } from "react-router-dom";
import useWebSocket from "../hooks/useWebSocket";
import { useAlertStore } from "../store/useAlertStore";
import { useAuthStore } from "../store/useAuthStore";
import "./Dashboard.css";

export default function Dashboard() {
  const { connectionStatus } = useWebSocket();
  const livePrices = useAlertStore((state) => state.livePrices);
  const alerts = useAlertStore((state) => state.alerts);
  const clearAlerts = useAlertStore((state) => state.clearAlerts);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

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

  // Get buy/sell recommendation based on price change
  const getRecommendation = (change) => {
    if (change >= 2) {
      return { signal: "STRONG BUY", class: "signal-strong-buy", description: "Bullish momentum" };
    } else if (change >= 0.5) {
      return { signal: "BUY", class: "signal-buy", description: "Positive trend" };
    } else if (change >= -0.5) {
      return { signal: "HOLD", class: "signal-hold", description: "Stable" };
    } else if (change >= -2) {
      return { signal: "DIP BUY", class: "signal-dip", description: "Potential opportunity" };
    } else {
      return { signal: "WATCH", class: "signal-watch", description: "High volatility" };
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    return new Date(timestamp).toLocaleTimeString();
  };

  const pricesList = Object.values(livePrices).sort((a, b) => b.change - a.change);

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-left">
          <div className="header-logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <h1>StockPulse</h1>
        </div>
        <div className="header-right">
          <div className={`connection-status ${getStatusColor()}`}>
            <span className="status-dot"></span>
            <span className="status-text">{getStatusText()}</span>
          </div>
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
                const rec = getRecommendation(stock.change);
                return (
                  <div key={stock.symbol} className="stock-card">
                    <div className="stock-header">
                      <div className="stock-info">
                        <span className="stock-symbol">{stock.symbol}</span>
                        <span className="stock-name">{stock.name}</span>
                      </div>
                      <div className={`recommendation ${rec.class}`}>
                        {rec.signal}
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
                    <div className="stock-footer">
                      <span className="rec-description">{rec.description}</span>
                      <span className="update-time">{formatTime(stock.updatedAt)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Alerts Section */}
        <section className="alerts-section">
          <div className="alerts-header">
            <h2>Price Alerts</h2>
            <div className="alerts-actions">
              <span className="alerts-count">{alerts.length} alerts</span>
              {alerts.length > 0 && (
                <button className="clear-button" onClick={clearAlerts}>
                  Clear All
                </button>
              )}
            </div>
          </div>

          <div className="alerts-container">
            {alerts.length === 0 ? (
              <div className="empty-alerts">
                <p>No triggered alerts. Create price alerts to get notified.</p>
              </div>
            ) : (
              <div className="alerts-list">
                {alerts.map((alert, index) => (
                  <div key={index} className={`alert-card alert-${alert.type || "info"}`}>
                    <div className="alert-icon">
                      {alert.type === "bullish" && (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                          <polyline points="17 6 23 6 23 12" />
                        </svg>
                      )}
                      {alert.type === "bearish" && (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
                          <polyline points="17 18 23 18 23 12" />
                        </svg>
                      )}
                      {(!alert.type || alert.type === "info") && (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="16" x2="12" y2="12" />
                          <line x1="12" y1="8" x2="12.01" y2="8" />
                        </svg>
                      )}
                    </div>
                    <div className="alert-content">
                      <div className="alert-header-row">
                        <span className="alert-title">{alert.symbol}</span>
                        <span className="alert-time">{new Date().toLocaleTimeString()}</span>
                      </div>
                      <p className="alert-message">{alert.message}</p>
                      {alert.price && (
                        <div className="alert-price">
                          <span className="price-value">${alert.price}</span>
                          {alert.change !== undefined && (
                            <span className={`price-change ${alert.change >= 0 ? "positive" : "negative"}`}>
                              {alert.change >= 0 ? "+" : ""}{alert.change}%
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

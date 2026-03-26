import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAlertStore } from "../store/useAlertStore";
import { useAuthStore } from "../store/useAuthStore";
import CreateAlertForm from "../components/CreateAlertForm";
import Sidebar from "../components/Sidebar";
import api from "../api/axios";
import "./Alerts.css";

export default function Alerts() {
  const [showAlertForm, setShowAlertForm] = useState(false);
  const [watchlist, setWatchlist] = useState([]);
  const alerts = useAlertStore((state) => state.alerts);
  const clearAlerts = useAlertStore((state) => state.clearAlerts);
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

  const handleSelectWatchlistStock = (symbol) => {
    navigate(`/predictions?symbol=${symbol}`);
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="alerts-layout">
      <Sidebar
        watchlist={watchlist}
        onSelectWatchlistStock={handleSelectWatchlistStock}
      />
      <div className="alerts-container">
        <header className="alerts-header">
          <div className="header-left">
            <h1>Price Alerts</h1>
            <span className="alerts-count">{alerts.length} alerts</span>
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

        <main className="alerts-main">
          <section className="create-alert-section">
            <div className="section-header">
              <h2>Create New Alert</h2>
              <button
                className="toggle-form-btn"
                onClick={() => setShowAlertForm(!showAlertForm)}
              >
                {showAlertForm ? (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                    Cancel
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    Create Alert
                  </>
                )}
              </button>
            </div>

            {showAlertForm && (
              <div className="alert-form-wrapper">
                <CreateAlertForm onClose={() => setShowAlertForm(false)} />
              </div>
            )}
          </section>

          <section className="triggered-alerts-section">
            <div className="section-header">
              <h2>Triggered Alerts</h2>
              {alerts.length > 0 && (
                <button className="clear-btn" onClick={clearAlerts}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                  Clear All
                </button>
              )}
            </div>

            <div className="alerts-list-container">
              {alerts.length === 0 ? (
                <div className="empty-state">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  <p>No triggered alerts</p>
                  <span>Create price alerts to get notified when stocks hit your target prices</span>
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
                          <span className="alert-symbol">{alert.symbol}</span>
                          <span className="alert-time">{new Date().toLocaleTimeString()}</span>
                        </div>
                        <p className="alert-message">{alert.message}</p>
                        {alert.price && (
                          <div className="alert-price-info">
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
    </div>
  );
}

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import api from "../api/axios";
import PredictionChart from "../components/PredictionChart";
import Sidebar from "../components/Sidebar";
import "./Predictions.css";

export default function Predictions() {
  const [selectedStock, setSelectedStock] = useState("AAPL");
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [availableStocks, setAvailableStocks] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  useEffect(() => {
    fetchAvailableStocks();
    fetchWatchlist();
  }, []);

  const fetchWatchlist = async () => {
    try {
      const response = await api.get("/api/watchlist/");
      setWatchlist(response.data);
    } catch (err) {
      console.error("Failed to fetch watchlist:", err);
    }
  };

  const handleSelectWatchlistStock = (symbol) => {
    setSelectedStock(symbol);
  };

  useEffect(() => {
    if (selectedStock) {
      fetchPrediction(selectedStock);
    }
  }, [selectedStock]);

  const fetchAvailableStocks = async () => {
    try {
      const response = await api.get("/api/stocks/");
      setAvailableStocks(response.data.stocks);
    } catch (err) {
      console.error("Failed to fetch stocks:", err);
    }
  };

  const fetchPrediction = async (symbol) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/api/predictions/${symbol}/`);
      if (response.data.error) {
        setError(response.data.error);
        setPrediction(null);
      } else {
        setPrediction(response.data);
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to fetch prediction");
      setPrediction(null);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const getTrendClass = (trend) => {
    switch (trend) {
      case "STRONG_BULLISH":
        return "trend-strong-bullish";
      case "BULLISH":
        return "trend-bullish";
      case "NEUTRAL":
        return "trend-neutral";
      case "BEARISH":
        return "trend-bearish";
      case "STRONG_BEARISH":
        return "trend-strong-bearish";
      default:
        return "trend-neutral";
    }
  };

  const getTrendIcon = (trend) => {
    if (trend?.includes("BULLISH")) {
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
          <polyline points="17 6 23 6 23 12" />
        </svg>
      );
    } else if (trend?.includes("BEARISH")) {
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
          <polyline points="17 18 23 18 23 12" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="5" y1="12" x2="19" y2="12" />
      </svg>
    );
  };

  return (
    <div className="predictions-layout">
      <Sidebar watchlist={watchlist} onSelectWatchlistStock={handleSelectWatchlistStock} />
      <div className="predictions-container">
        <header className="predictions-header">
          <div className="header-left">
            <h1>AI Predictions</h1>
            <span className="page-badge">LSTM Model</span>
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

        <main className="predictions-main">
        <section className="stock-selector-section">
          <h2>Select Stock for Prediction</h2>
          <div className="stock-grid">
            {availableStocks.map((stock) => (
              <button
                key={stock}
                className={`stock-chip ${selectedStock === stock ? "active" : ""}`}
                onClick={() => setSelectedStock(stock)}
              >
                {stock}
              </button>
            ))}
          </div>
        </section>

        {loading && (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Training LSTM model and generating predictions...</p>
            <span className="loading-hint">This may take a moment for first-time predictions</span>
          </div>
        )}

        {error && (
          <div className="error-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <p>{error}</p>
          </div>
        )}

        {prediction && !loading && (
          <>
            <section className="prediction-summary">
              <div className="summary-card">
                <div className="summary-header">
                  <h2>{prediction.symbol}</h2>
                  <div className={`trend-badge ${getTrendClass(prediction.trend)}`}>
                    {getTrendIcon(prediction.trend)}
                    <span>{prediction.trend?.replace("_", " ")}</span>
                  </div>
                </div>

                <div className="price-comparison">
                  <div className="price-box current">
                    <span className="label">Current Price</span>
                    <span className="value">${prediction.current_price?.toLocaleString()}</span>
                  </div>
                  <div className="price-arrow">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </div>
                  <div className="price-box predicted">
                    <span className="label">30-Day Prediction</span>
                    <span className="value">${prediction.predicted_price_30d?.toLocaleString()}</span>
                    <span className={`change ${prediction.price_change_percent >= 0 ? "positive" : "negative"}`}>
                      {prediction.price_change_percent >= 0 ? "+" : ""}
                      {prediction.price_change_percent}%
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <section className="chart-section">
              <h3>Price Prediction Chart</h3>
              <div className="chart-wrapper">
                <PredictionChart prediction={prediction} />
              </div>
            </section>

            <section className="metrics-section">
              <h3>Model Performance Metrics</h3>
              <div className="metrics-grid">
                <div className="metric-card">
                  <span className="metric-label">RMSE</span>
                  <span className="metric-value">{prediction.metrics?.rmse}</span>
                  <span className="metric-desc">Root Mean Square Error</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">MAE</span>
                  <span className="metric-value">{prediction.metrics?.mae}</span>
                  <span className="metric-desc">Mean Absolute Error</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">MSE</span>
                  <span className="metric-value">{prediction.metrics?.mse}</span>
                  <span className="metric-desc">Mean Squared Error</span>
                </div>
              </div>
            </section>

            <section className="model-info-section">
              <h3>Model Information</h3>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Model Type</span>
                  <span className="info-value">{prediction.model_info?.type}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Architecture</span>
                  <span className="info-value">{prediction.model_info?.architecture}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Look-back Period</span>
                  <span className="info-value">{prediction.model_info?.look_back_days} days</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Training Epochs</span>
                  <span className="info-value">{prediction.model_info?.training_epochs}</span>
                </div>
              </div>
            </section>

            <section className="predictions-table-section">
              <h3>30-Day Price Predictions</h3>
              <div className="predictions-table-wrapper">
                <table className="predictions-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Predicted Price</th>
                      <th>Change from Today</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prediction.predictions?.dates?.map((date, index) => {
                      const predictedPrice = prediction.predictions.prices[index];
                      const changePercent = ((predictedPrice - prediction.current_price) / prediction.current_price * 100).toFixed(2);
                      return (
                        <tr key={date}>
                          <td>{date}</td>
                          <td>${predictedPrice?.toLocaleString()}</td>
                          <td className={changePercent >= 0 ? "positive" : "negative"}>
                            {changePercent >= 0 ? "+" : ""}{changePercent}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>

        <footer className="predictions-footer">
          <p>
            Predictions are generated using LSTM (Long Short-Term Memory) neural networks.
            Past performance does not guarantee future results. Use predictions for informational purposes only.
          </p>
        </footer>
      </div>
    </div>
  );
}

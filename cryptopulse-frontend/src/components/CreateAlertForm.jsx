import { useState } from "react";
import api from "../api/axios";
import "./CreateAlertForm.css";

const POPULAR_STOCKS = [
  { symbol: "AAPL", name: "Apple" },
  { symbol: "MSFT", name: "Microsoft" },
  { symbol: "GOOGL", name: "Google" },
  { symbol: "AMZN", name: "Amazon" },
  { symbol: "NVDA", name: "NVIDIA" },
  { symbol: "META", name: "Meta" },
  { symbol: "TSLA", name: "Tesla" },
  { symbol: "JPM", name: "JPMorgan" },
  { symbol: "V", name: "Visa" },
  { symbol: "JNJ", name: "Johnson & Johnson" },
  { symbol: "WMT", name: "Walmart" },
  { symbol: "PG", name: "Procter & Gamble" },
  { symbol: "HD", name: "Home Depot" },
  { symbol: "BAC", name: "Bank of America" },
  { symbol: "DIS", name: "Disney" },
];

export default function CreateAlertForm({ onAlertCreated, onClose }) {
  const [symbol, setSymbol] = useState("AAPL");
  const [condition, setCondition] = useState(">");
  const [threshold, setThreshold] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!threshold || isNaN(parseFloat(threshold))) {
      setError("Please enter a valid price");
      return;
    }

    setLoading(true);
    try {
      await api.post("/api/alerts/", {
        symbol,
        condition,
        threshold: parseFloat(threshold),
      });
      setThreshold("");
      if (onAlertCreated) onAlertCreated();
      if (onClose) onClose();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to create alert");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-alert-form">
      <div className="form-header">
        <h3>Create Price Alert</h3>
        {onClose && (
          <button className="close-btn" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label>Stock</label>
            <select value={symbol} onChange={(e) => setSymbol(e.target.value)}>
              {POPULAR_STOCKS.map((stock) => (
                <option key={stock.symbol} value={stock.symbol}>
                  {stock.symbol} - {stock.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group condition-group">
            <label>Condition</label>
            <select value={condition} onChange={(e) => setCondition(e.target.value)}>
              <option value=">">Above</option>
              <option value="<">Below</option>
            </select>
          </div>

          <div className="form-group">
            <label>Price ($)</label>
            <input
              type="number"
              step="0.01"
              placeholder="250.00"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
            />
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}

        <div className="form-actions">
          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? "Creating..." : "Create Alert"}
          </button>
        </div>
      </form>

      <p className="form-hint">
        You'll be notified when {symbol} goes {condition === ">" ? "above" : "below"} ${threshold || "___"}
      </p>
    </div>
  );
}

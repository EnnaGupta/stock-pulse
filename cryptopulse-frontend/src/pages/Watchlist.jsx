import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import Sidebar from "../components/Sidebar";
import api from "../api/axios";
import "./Watchlist.css";

export default function Watchlist() {
  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSymbol, setSelectedSymbol] = useState("");
  const [availableStocks, setAvailableStocks] = useState([]);
  const [stockPrices, setStockPrices] = useState({});
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  useEffect(() => {
    fetchWatchlist();
    fetchAvailableStocks();
  }, []);

  useEffect(() => {
    fetchPrices();
  }, [watchlist]);

  const fetchWatchlist = async () => {
    try {
      const response = await api.get("/api/watchlist/");
      setWatchlist(response.data);
    } catch (err) {
      console.error("Failed to fetch watchlist:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableStocks = async () => {
    try {
      const response = await api.get("/api/stocks/");
      setAvailableStocks(response.data.stocks || []);
    } catch (err) {
      console.error("Failed to fetch available stocks:", err);
    }
  };

  const fetchPrices = async () => {
    try {
      const response = await api.get("/api/stocks/prices/");
      const prices = {};
      response.data.forEach((stock) => {
        prices[stock.symbol] = stock;
      });
      setStockPrices(prices);
    } catch (err) {
      console.error("Failed to fetch prices:", err);
    }
  };

  const addToWatchlist = async (e) => {
    e.preventDefault();
    if (!selectedSymbol) return;

    try {
      const response = await api.post("/api/watchlist/", {
        symbol: selectedSymbol.toUpperCase(),
      });
      setWatchlist([...watchlist, response.data]);
      setSelectedSymbol("");
    } catch (err) {
      console.error("Failed to add to watchlist:", err);
    }
  };

  // Filter out stocks already in watchlist
  const watchlistSymbols = watchlist.map((item) => item.symbol);
  const filteredStocks = availableStocks.filter(
    (stock) => !watchlistSymbols.includes(stock)
  );

  const removeFromWatchlist = async (id) => {
    try {
      await api.delete(`/api/watchlist/${id}/`);
      setWatchlist(watchlist.filter((item) => item.id !== id));
    } catch (err) {
      console.error("Failed to remove from watchlist:", err);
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
    <div className="watchlist-layout">
      <Sidebar
        watchlist={watchlist}
        onSelectWatchlistStock={handleSelectWatchlistStock}
      />
      <div className="watchlist-container">
        <header className="watchlist-header">
          <div className="header-left">
            <h1>Watchlist</h1>
            <span className="item-count">{watchlist.length} stocks</span>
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

        <main className="watchlist-main">
          <section className="add-stock-section">
            <h2>Add Stock to Watchlist</h2>
            <form className="add-stock-form" onSubmit={addToWatchlist}>
              <select
                value={selectedSymbol}
                onChange={(e) => setSelectedSymbol(e.target.value)}
                className="stock-select"
              >
                <option value="">Select a stock...</option>
                {filteredStocks.map((stock) => (
                  <option key={stock} value={stock}>
                    {stock}
                  </option>
                ))}
              </select>
              <button type="submit" className="add-btn" disabled={!selectedSymbol}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Add Stock
              </button>
            </form>
          </section>

          <section className="watchlist-stocks-section">
            <h2>Your Watchlist</h2>
            {loading ? (
              <div className="loading-state">Loading watchlist...</div>
            ) : watchlist.length === 0 ? (
              <div className="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                <p>Your watchlist is empty</p>
                <span>Add stocks above to start tracking them</span>
              </div>
            ) : (
              <div className="stocks-grid">
                {watchlist.map((item) => {
                  const priceData = stockPrices[item.symbol];
                  return (
                    <div key={item.id} className="stock-card">
                      <div className="stock-main">
                        <div className="stock-identity">
                          <span className="stock-symbol">{item.symbol}</span>
                          {priceData && (
                            <span className="stock-name">{priceData.name}</span>
                          )}
                        </div>
                        {priceData && (
                          <div className="stock-pricing">
                            <span className="stock-price">
                              ${priceData.price?.toLocaleString()}
                            </span>
                            <span
                              className={`stock-change ${
                                priceData.change >= 0 ? "positive" : "negative"
                              }`}
                            >
                              {priceData.change >= 0 ? "+" : ""}
                              {priceData.change?.toFixed(2)}%
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="stock-actions">
                        <button
                          className="view-predictions-btn"
                          onClick={() => navigate(`/predictions?symbol=${item.symbol}`)}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                          </svg>
                          Predictions
                        </button>
                        <button
                          className="remove-btn"
                          onClick={() => removeFromWatchlist(item.id)}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>
                      </div>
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

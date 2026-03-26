import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import Sidebar from "../components/Sidebar";
import api from "../api/axios";
import "./News.css";

export default function News() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [watchlist, setWatchlist] = useState([]);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  useEffect(() => {
    fetchNews();
    fetchWatchlist();
  }, []);

  const fetchNews = async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/stocks/news/");
      setNews(response.data.news || []);
    } catch (err) {
      console.error("Failed to fetch news:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchWatchlist = async () => {
    try {
      const response = await api.get("/api/watchlist/");
      setWatchlist(response.data);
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

  const formatDate = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="news-layout">
      <Sidebar
        watchlist={watchlist}
        onSelectWatchlistStock={handleSelectWatchlistStock}
      />
      <div className="news-container">
        <header className="news-header">
          <div className="header-left">
            <h1>Market News</h1>
            <button className="refresh-btn" onClick={fetchNews}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 4v6h-6M1 20v-6h6" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
              Refresh
            </button>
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

        <main className="news-main">
          {loading ? (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <p>Loading market news...</p>
            </div>
          ) : news.length === 0 ? (
            <div className="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1" />
                <path d="M18 14h-8" />
                <path d="M15 18h-5" />
                <path d="M10 6h4" />
                <circle cx="17" cy="10" r="3" />
              </svg>
              <p>No news available</p>
              <span>Check back later for market updates</span>
            </div>
          ) : (
            <div className="news-grid">
              {news.map((item, index) => (
                <a
                  key={index}
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="news-card"
                >
                  {item.thumbnail && (
                    <img
                      src={item.thumbnail}
                      alt=""
                      className="news-thumbnail"
                    />
                  )}
                  <div className="news-content">
                    <h3 className="news-title">{item.title}</h3>
                    <div className="news-meta">
                      <span className="news-publisher">{item.publisher}</span>
                      <span className="news-date">{formatDate(item.providerPublishTime)}</span>
                    </div>
                    {item.relatedSymbols && item.relatedSymbols.length > 0 && (
                      <div className="news-symbols">
                        {item.relatedSymbols.slice(0, 3).map((symbol) => (
                          <span key={symbol} className="news-symbol">
                            {symbol}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="news-arrow">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </div>
                </a>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

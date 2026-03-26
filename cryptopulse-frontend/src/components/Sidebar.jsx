import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./Sidebar.css";

export default function Sidebar({ watchlist = [], onSelectWatchlistStock }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [expandedSection, setExpandedSection] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const isActive = (path) => location.pathname === path;

  const menuItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" />
          <rect x="14" y="3" width="7" height="7" />
          <rect x="14" y="14" width="7" height="7" />
          <rect x="3" y="14" width="7" height="7" />
        </svg>
      ),
      path: "/dashboard",
    },
    {
      id: "predictions",
      label: "AI Predictions",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 21H4.6c-.56 0-.84 0-1.054-.109a1 1 0 0 1-.437-.437C3 20.24 3 19.96 3 19.4V3" />
          <path d="m7 14 4-4 4 4 6-6" />
        </svg>
      ),
      path: "/predictions",
    },
    {
      id: "alerts",
      label: "Price Alerts",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      ),
      path: "/alerts",
    },
    {
      id: "watchlist",
      label: "Watchlist",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      ),
      path: "/watchlist",
      hasDropdown: true,
      dropdownItems: watchlist,
    },
    {
      id: "news",
      label: "Market News",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M19 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1m2 13a2 2 0 0 1-2-2V7m2 13a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2" />
          <line x1="9" y1="9" x2="13" y2="9" />
          <line x1="9" y1="13" x2="13" y2="13" />
        </svg>
      ),
      path: "/news",
    },
  ];

  const handleNavClick = (item) => {
    if (item.path) {
      navigate(item.path);
      if (item.scrollTo) {
        setTimeout(() => {
          const element = document.querySelector(`.${item.scrollTo}`);
          if (element) {
            element.scrollIntoView({ behavior: "smooth" });
          }
        }, 100);
      }
    }
  };

  return (
    <aside className={`sidebar ${isCollapsed ? "collapsed" : ""}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
        </div>
        {!isCollapsed && <span className="sidebar-title">StockLens</span>}
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <div key={item.id} className="nav-item-wrapper">
            <button
              className={`nav-item ${isActive(item.path) && !item.scrollTo ? "active" : ""}`}
              onClick={() => {
                if (item.hasDropdown) {
                  toggleSection(item.id);
                  if (item.path) {
                    navigate(item.path);
                  }
                } else {
                  handleNavClick(item);
                }
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              {!isCollapsed && (
                <>
                  <span className="nav-label">{item.label}</span>
                  {item.hasDropdown && (
                    <svg
                      className={`dropdown-arrow ${expandedSection === item.id ? "expanded" : ""}`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  )}
                </>
              )}
            </button>

            {/* Dropdown for Watchlist */}
            {item.hasDropdown && expandedSection === item.id && !isCollapsed && (
              <div className="nav-dropdown">
                {item.dropdownItems.length === 0 ? (
                  <span className="dropdown-empty">No stocks in watchlist</span>
                ) : (
                  item.dropdownItems.map((stock) => (
                    <button
                      key={stock.id}
                      className="dropdown-item"
                      onClick={() => onSelectWatchlistStock && onSelectWatchlistStock(stock.symbol)}
                    >
                      <span className="dropdown-symbol">{stock.symbol}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        ))}
      </nav>

      <button
        className="sidebar-toggle"
        onClick={() => setIsCollapsed(!isCollapsed)}
        title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          {isCollapsed ? (
            <polyline points="9 18 15 12 9 6" />
          ) : (
            <polyline points="15 18 9 12 15 6" />
          )}
        </svg>
      </button>
    </aside>
  );
}

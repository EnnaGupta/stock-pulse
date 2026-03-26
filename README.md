# StockLens

Real-time stock monitoring application with AI-powered price predictions, technical analysis, and price alerts.

## Features

- **Live Stock Prices**: Real-time updates for 15 popular stocks via WebSocket
- **Technical Analysis**: RSI, SMA20, SMA50, Volume Ratio indicators
- **AI Predictions**: LSTM neural network with 1-year look-back for 30-day price predictions
- **Price Prediction Charts**: Interactive Chart.js visualization of historical and predicted prices
- **Price Alerts**: Create custom alerts for specific price thresholds
- **Buy/Sell Signals**: Automated recommendations based on technical indicators
- **Stock News**: Real-time news feed in Dashboard with market updates
- **Stock Comparison**: Compare up to 5 stocks side-by-side with predictions
- **Watchlist**: Add/remove stocks to track with live price updates
- **User Registration**: Self-service user registration with validation

## Tech Stack

**Backend:**
- Django + Django REST Framework
- Django Channels (WebSocket)
- Celery + Redis (Background tasks)
- PostgreSQL
- TensorFlow/Keras (LSTM predictions)
- yfinance (Stock data)

**Frontend:**
- React + Vite
- Zustand (State management)
- React Router
- Chart.js (Price prediction charts)

## Prerequisites

- Docker & Docker Compose
- Node.js 18+ (for local frontend development)

## Quick Start

### 1. Clone and navigate to the project

```bash
cd crypto-pulse-project
```

### 2. Start the backend services

```bash
# Build and start all services
docker-compose up -d --build

# Or build individually if needed
docker-compose build django
docker-compose up -d
```

### 3. Create a superuser (first time only)

```bash
docker-compose exec django python manage.py createsuperuser
```

### 4. Start the frontend

```bash
cd cryptopulse-frontend
npm install
npm run dev
```

### 5. Access the application

- Frontend: http://localhost:5173
- Backend API: http://127.0.0.1:8000
- Admin: http://127.0.0.1:8000/admin

## Docker Commands

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f django
docker-compose logs -f celery
docker-compose logs -f celery-beat

# Rebuild after code changes
docker-compose up -d --build

# Rebuild specific service
docker-compose build django
docker-compose up -d django

# Access Django shell
docker-compose exec django python manage.py shell

# Run migrations
docker-compose exec django python manage.py migrate
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/register/` | POST | Register new user |
| `/api/token/` | POST | Get JWT tokens |
| `/api/token/refresh/` | POST | Refresh JWT token |
| `/api/alerts/` | GET/POST | List/Create price alerts |
| `/api/alerts/{id}/` | GET/PUT/DELETE | Manage specific alert |
| `/api/watchlist/` | GET/POST | List/Add watchlist items |
| `/api/watchlist/{id}/` | DELETE | Remove from watchlist |
| `/api/predictions/{symbol}/` | GET | Get LSTM prediction for stock |
| `/api/predictions/` | GET | Get predictions for multiple stocks |
| `/api/stocks/` | GET | List available stocks |
| `/api/news/{symbol}/` | GET | Get news for specific stock |
| `/api/news/` | GET | Get market news |
| `/api/compare/?symbols=` | GET | Compare multiple stocks (comma-separated) |

## WebSocket

Connect to `ws://127.0.0.1:8000/ws/alerts/?token={JWT_TOKEN}` for real-time updates.

## Project Structure

```
crypto-pulse-project/
├── cryptopulse/                 # Django backend
│   ├── alerts/
│   │   ├── consumers.py         # WebSocket consumer
│   │   ├── ml_predictor.py      # LSTM prediction service (1-year look-back)
│   │   ├── services.py          # Stock data & analysis
│   │   ├── news_service.py      # Stock news fetching
│   │   ├── tasks.py             # Celery tasks
│   │   └── views.py             # API views
│   ├── cryptopulse/
│   │   ├── settings.py
│   │   └── urls.py
│   ├── requirements.txt
│   └── Dockerfile
├── cryptopulse-frontend/        # React frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── PredictionChart.jsx  # Chart.js visualization
│   │   │   └── CreateAlertForm.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Predictions.jsx
│   │   │   ├── Register.jsx
│   │   │   └── Login.jsx
│   │   ├── hooks/
│   │   ├── store/
│   │   └── api/
│   └── package.json
└── docker-compose.yml
```

## ML Model Configuration

The LSTM prediction model uses the following configuration:

| Parameter | Value |
|-----------|-------|
| Look-back Period | 365 days (1 year) |
| Historical Data | 3 years |
| Training Epochs | 25 |
| Architecture | 3-layer LSTM with Dropout |
| Batch Size | 32 |

The model trains on first request per stock and caches in memory for subsequent predictions.

## Troubleshooting

**WebSocket disconnects:**
- Ensure you're logged in with valid credentials
- Check if Django and Redis services are running

**No stock data showing:**
- Wait for the first Celery beat cycle (60 seconds)
- Check Celery logs: `docker-compose logs -f celery`

**Predictions taking too long:**
- First prediction trains the LSTM model (may take a moment)
- Subsequent predictions for the same stock use cached model

**Build fails at TensorFlow:**
- TensorFlow is large (~500MB), ensure stable internet
- May take 3-5 minutes to install

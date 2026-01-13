# Stock Portfolio Tracker

A full-stack web application for tracking stock investments in real-time.

## Features

- Real-time stock price fetching
- Profit/Loss calculations
- Portfolio performance charts
- Local storage persistence
- Clean, minimalist design

## Tech Stack

**Frontend:**
- React 18
- Vite
- Recharts (data visualization)
- Axios (HTTP client)

**Backend:**
- Node.js
- Express
- Finnhub API (stock data)

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- Finnhub API key (free at [finnhub.io](https://finnhub.io))

### Installation

1. Clone the repository:
```bash
git clone https://github.com/soumildesai/stock-portfolio-tracker.git
cd stock-portfolio-tracker
```

2. Install backend dependencies:
```bash
cd backend
npm install
```

3. Create `.env` file in backend folder:
```
FINNHUB_API_KEY=your_api_key_here
```

4. Install frontend dependencies:
```bash
cd ../frontend
npm install
```

### Running the Application

1. Start the backend server (in backend folder):
```bash
npm run dev
```

2. Start the frontend (in frontend folder, separate terminal):
```bash
npm run dev
```

3. Open your browser to `http://localhost:5173`

## Usage

1. Enter a stock symbol (e.g., AAPL, MSFT, GOOGL)
2. Enter the number of shares
3. Click "Add Stock" - the app will fetch the current price
4. View your portfolio performance in real-time
5. Click "Refresh Prices" to update stock prices


## Future Enhancements

- User authentication
- Database integration (MongoDB/PostgreSQL)
- Historical price charts for individual stocks
- Export portfolio data
- Multiple portfolio support


## Author

Soumil Desai - Catalyst Final Project
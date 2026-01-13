import { useState, useEffect } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import './App.css';

function App() {
  const [portfolioStocks, setPortfolioStocks] = useState([]);
  const [stockPrices, setStockPrices] = useState({});
  const [newStock, setNewStock] = useState({
    symbol: '',
    shares: ''
  });
  const [loading, setLoading] = useState(false);
  const [fetchingPrices, setFetchingPrices] = useState(false);
  const [error, setError] = useState('');
  const [chartData, setChartData] = useState([]);

  const API_URL = 'http://localhost:3001/api';
  const STORAGE_KEY = 'portfolio-stocks';

  // Load portfolio from local storage on mount
  useEffect(() => {
    loadPortfolioFromStorage();
  }, []);

  // Save portfolio to local storage whenever it changes
  useEffect(() => {
    if (portfolioStocks.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(portfolioStocks));
    }
  }, [portfolioStocks]);

  // Fetch current prices when portfolio changes
  useEffect(() => {
    if (portfolioStocks.length > 0) {
      fetchCurrentPrices();
    }
  }, [portfolioStocks]);

  // Update chart data when stocks or prices change
  useEffect(() => {
    generateChartData();
  }, [portfolioStocks, stockPrices]);

  // Load portfolio from local storage
  const loadPortfolioFromStorage = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsedStocks = JSON.parse(saved);
        setPortfolioStocks(parsedStocks);
      }
    } catch (error) {
      console.error('Error loading from local storage:', error);
    }
  };

  // Clear all portfolio data
  const clearPortfolio = () => {
    if (window.confirm('Are you sure you want to clear your entire portfolio? This cannot be undone.')) {
      setPortfolioStocks([]);
      setStockPrices({});
      setChartData([]);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  // Fetch current prices for all stocks
  const fetchCurrentPrices = async () => {
    setFetchingPrices(true);
    const prices = {};
    
    for (const stock of portfolioStocks) {
      try {
        const response = await axios.get(`${API_URL}/stock/${stock.symbol}`);
        
        if (response.data && response.data.c) {
          prices[stock.symbol] = response.data.c;
        }
      } catch (error) {
        console.error(`Error fetching price for ${stock.symbol}:`, error);
      }
    }
    
    setStockPrices(prices);
    setFetchingPrices(false);
  };

  // Generate chart data showing portfolio value over time
  const generateChartData = () => {
    if (portfolioStocks.length === 0) {
      setChartData([]);
      return;
    }

    // Sort stocks by purchase date
    const sortedStocks = [...portfolioStocks].sort((a, b) => 
      new Date(a.purchaseDate) - new Date(b.purchaseDate)
    );

    const data = [];
    let cumulativeInvested = 0;

    // Add starting point (day before first stock)
    data.push({
      date: 'Start',
      invested: 0,
      value: 0
    });

    // Add a point for each stock purchase
    sortedStocks.forEach((stock, index) => {
      const purchaseValue = stock.shares * stock.purchasePrice;
      cumulativeInvested += purchaseValue;
      
      // Calculate current value at each point
      let valueAtPoint = 0;
      for (let i = 0; i <= index; i++) {
        const s = sortedStocks[i];
        const currentPrice = stockPrices[s.symbol] || s.purchasePrice;
        valueAtPoint += s.shares * currentPrice;
      }

      const date = new Date(stock.purchaseDate);
      data.push({
        date: `${date.getMonth() + 1}/${date.getDate()}`,
        invested: cumulativeInvested,
        value: valueAtPoint
      });
    });

    // Add current point if we have live prices
    if (Object.keys(stockPrices).length > 0) {
      const currentValue = calculateCurrentValue();
      data.push({
        date: 'Now',
        invested: cumulativeInvested,
        value: currentValue
      });
    }

    setChartData(data);
  };

  const addStock = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // First, fetch the current price
      const priceResponse = await axios.get(`${API_URL}/stock/${newStock.symbol.toUpperCase()}`);
      
      if (!priceResponse.data || !priceResponse.data.c) {
        setError('Invalid stock symbol or unable to fetch price');
        setLoading(false);
        return;
      }

      const currentPrice = priceResponse.data.c;

      // Create new stock with local ID
      const newStockData = {
        id: Date.now(),
        symbol: newStock.symbol.toUpperCase(),
        shares: parseFloat(newStock.shares),
        purchasePrice: currentPrice,
        purchaseDate: new Date().toISOString()
      };

      setPortfolioStocks([...portfolioStocks, newStockData]);
      setNewStock({ symbol: '', shares: '' });
    } catch (error) {
      console.error('Error adding stock:', error);
      setError('Failed to add stock. Please check the symbol and try again.');
    }
    setLoading(false);
  };

  const removeStock = (id) => {
    setPortfolioStocks(portfolioStocks.filter(stock => stock.id !== id));
  };

  const calculateTotalInvested = () => {
    return portfolioStocks.reduce((total, stock) => {
      return total + (stock.shares * stock.purchasePrice);
    }, 0);
  };

  const calculateCurrentValue = () => {
    return portfolioStocks.reduce((total, stock) => {
      const currentPrice = stockPrices[stock.symbol] || stock.purchasePrice;
      return total + (stock.shares * currentPrice);
    }, 0);
  };

  const calculateStockProfitLoss = (stock) => {
    const currentPrice = stockPrices[stock.symbol] || stock.purchasePrice;
    const invested = stock.shares * stock.purchasePrice;
    const current = stock.shares * currentPrice;
    return current - invested;
  };

  const calculateStockProfitLossPercent = (stock) => {
    const profitLoss = calculateStockProfitLoss(stock);
    const invested = stock.shares * stock.purchasePrice;
    return (profitLoss / invested) * 100;
  };

  // Custom tooltip for the chart
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="chart-tooltip">
          <p className="tooltip-date">{data.date}</p>
          <p className="tooltip-invested">Invested: ${data.invested.toFixed(2)}</p>
          <p className="tooltip-value">Value: ${data.value.toFixed(2)}</p>
          <p className={`tooltip-change ${data.value >= data.invested ? 'profit' : 'loss'}`}>
            {data.value >= data.invested ? '+' : ''}${(data.value - data.invested).toFixed(2)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Stock Portfolio Tracker</h1>
        <p className="subtitle">Monitor your investments in real-time - by Soumil Desai</p>
      </header>

      <div className="container">
        {/* Add Stock Form */}
        <div className="card">
          <h2>Add New Stock</h2>
          <form onSubmit={addStock}>
            <input
              type="text"
              placeholder="Stock Symbol (e.g., AAPL)"
              value={newStock.symbol}
              onChange={(e) => setNewStock({...newStock, symbol: e.target.value})}
              required
            />
            <input
              type="number"
              step="0.01"
              placeholder="Number of Shares"
              value={newStock.shares}
              onChange={(e) => setNewStock({...newStock, shares: e.target.value})}
              required
            />
            {error && <p className="error-message">{error}</p>}
            <button type="submit" disabled={loading}>
              {loading ? 'Fetching Price & Adding...' : 'Add Stock'}
            </button>
            <p className="form-hint">Purchase price will be set to current market price</p>
          </form>
        </div>

        {/* Portfolio Summary */}
        <div className="card summary-card">
          <div className="summary-header">
            <h2>Portfolio Summary</h2>
            <div className="header-actions">
              <button 
                className="refresh-btn" 
                onClick={fetchCurrentPrices}
                disabled={fetchingPrices || portfolioStocks.length === 0}
              >
                {fetchingPrices ? 'Updating...' : 'Refresh Prices'}
              </button>
              {portfolioStocks.length > 0 && (
                <button 
                  className="clear-btn" 
                  onClick={clearPortfolio}
                >
                  Clear All
                </button>
              )}
            </div>
          </div>
          
          <div className="summary-stats">
            <div className="stat">
              <span className="stat-label">Total Invested</span>
              <span className="stat-value">${calculateTotalInvested().toFixed(2)}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Current Value</span>
              <span className="stat-value">${calculateCurrentValue().toFixed(2)}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Total Profit/Loss</span>
              <span className={`stat-value ${calculateCurrentValue() - calculateTotalInvested() >= 0 ? 'profit' : 'loss'}`}>
                ${(calculateCurrentValue() - calculateTotalInvested()).toFixed(2)}
              </span>
            </div>
            <div className="stat">
              <span className="stat-label">Total Stocks</span>
              <span className="stat-value">{portfolioStocks.length}</span>
            </div>
          </div>
        </div>

        {/* Portfolio Performance Chart */}
        {chartData.length > 0 && (
          <div className="card chart-card">
            <h2>Portfolio Performance</h2>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis 
                    dataKey="date" 
                    stroke="#78716c"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis 
                    stroke="#78716c"
                    style={{ fontSize: '12px' }}
                    tickFormatter={(value) => `$${value.toFixed(0)}`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Line 
                    type="monotone" 
                    dataKey="invested" 
                    stroke="#a8a29e" 
                    strokeWidth={2}
                    dot={{ fill: '#a8a29e', r: 4 }}
                    name="Invested"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="value" 
                    stroke="#16a34a" 
                    strokeWidth={3}
                    dot={{ fill: '#16a34a', r: 5 }}
                    name="Current Value"
                  />
                </LineChart>
              </ResponsiveContainer>
              <div className="chart-legend">
                <div className="legend-item">
                  <span className="legend-dot invested"></span>
                  <span>Total Invested</span>
                </div>
                <div className="legend-item">
                  <span className="legend-dot value"></span>
                  <span>Current Value</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Stock List */}
        <div className="card">
          <h2>Your Holdings</h2>
          {portfolioStocks.length === 0 ? (
            <p className="empty-state">No stocks yet. Add your first stock above!</p>
          ) : (
            <div className="stocks-list">
              {portfolioStocks.map((stock) => {
                const currentPrice = stockPrices[stock.symbol];
                const profitLoss = calculateStockProfitLoss(stock);
                const profitLossPercent = calculateStockProfitLossPercent(stock);
                
                return (
                  <div key={stock.id} className="stock-item">
                    <div className="stock-main">
                      <div className="stock-header">
                        <h3>{stock.symbol}</h3>
                        {currentPrice ? (
                          <span className="current-price">${currentPrice.toFixed(2)}</span>
                        ) : (
                          <span className="loading-price">Loading...</span>
                        )}
                      </div>
                      
                      <div className="stock-details">
                        <div className="detail">
                          <span className="detail-label">Shares:</span>
                          <span>{stock.shares}</span>
                        </div>
                        <div className="detail">
                          <span className="detail-label">Avg Cost:</span>
                          <span>${stock.purchasePrice.toFixed(2)}</span>
                        </div>
                        <div className="detail">
                          <span className="detail-label">Total Value:</span>
                          <span>${((currentPrice || stock.purchasePrice) * stock.shares).toFixed(2)}</span>
                        </div>
                      </div>

                      <div className={`profit-loss ${profitLoss >= 0 ? 'profit' : 'loss'}`}>
                        <span className="pnl-amount">
                          {profitLoss >= 0 ? '+' : ''}${Math.abs(profitLoss).toFixed(2)}
                        </span>
                        <span className="pnl-percent">
                          ({profitLoss >= 0 ? '+' : ''}{profitLossPercent.toFixed(2)}%)
                        </span>
                      </div>
                    </div>
                    
                    <button 
                      className="remove-btn"
                      onClick={() => removeStock(stock.id)}
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
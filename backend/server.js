const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage (resets when server restarts)
let portfolioStocks = [];

// Get stock quote from Finnhub API
app.get('/api/stock/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const API_KEY = process.env.FINNHUB_API_KEY || 'demo';
    
    const response = await axios.get(
      `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${API_KEY}`
    );
    
    res.json(response.data);
  } catch (error) {
    console.error('Error fetching stock data:', error.message);
    res.status(500).json({ error: 'Failed to fetch stock data' });
  }
});

// Get portfolio
app.get('/api/portfolio', (req, res) => {
  res.json(portfolioStocks);
});

// Add stock to portfolio
app.post('/api/portfolio', (req, res) => {
  const newStock = {
    id: Date.now(),
    ...req.body
  };
  portfolioStocks.push(newStock);
  res.json(newStock);
});

// Remove stock from portfolio
app.delete('/api/portfolio/:id', (req, res) => {
  const { id } = req.params;
  portfolioStocks = portfolioStocks.filter(stock => stock.id !== parseInt(id));
  res.json({ message: 'Stock removed' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
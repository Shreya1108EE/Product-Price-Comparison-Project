const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  title: { type: String, required: true },
  currentPrice: { type: Number, required: true },
  targetPrice: { type: Number, required: true },
  url: { type: String, required: true },
  platform: { type: String, required: true },
  image: String,
  userEmail: { type: String, required: true },
  // We will manage this array carefully in the worker
  priceHistory: [{
    price: { type: Number, required: true },
    date: { type: Date, default: Date.now }
  }],
  lastChecked: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Product', productSchema);
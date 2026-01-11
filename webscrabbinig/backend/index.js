require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { spawn } = require('child_process');
const path = require('path');
const Product = require('./models/Product');

const app = express();
app.use(express.json());
app.use(cors());

// Connect to MongoDB (User & Alert Prefs DB)
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB Atlas'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

// --- SEARCH ROUTE ---
app.post('/api/search', (req, res) => {
    const { productName } = req.body;
    const scriptPath = path.join(__dirname, '../web/scraper.py');
    const pythonProcess = spawn('python', [scriptPath, productName]);

    let dataBuffer = '';
    pythonProcess.stdout.on('data', (data) => { dataBuffer += data.toString(); });
    pythonProcess.on('close', () => {
        try { res.json(JSON.parse(dataBuffer)); } 
        catch (e) { res.status(500).json({ error: "Scraping failed" }); }
    });
});

// --- SET ALERT ROUTE ---
app.post('/api/alerts', async (req, res) => {
    try {
        const newAlert = new Product(req.body);
        await newAlert.save();
        res.status(201).json({ message: "Alert set successfully!" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});
// Add this route to your existing backend/index.js
app.post('/api/alerts', async (req, res) => {
    try {
        const { title, currentPrice, targetPrice, url, platform, image, userEmail } = req.body;
        const newProduct = new Product({
            title, currentPrice, targetPrice, url, platform, image, userEmail
        });
        await newProduct.save();
        res.status(201).json({ message: "Alert saved successfully!" });
    } catch (error) {
        res.status(500).json({ error: "Failed to save alert." });
    }
});

app.listen(3000, () => console.log('🚀 Gateway running on http://localhost:3000'));
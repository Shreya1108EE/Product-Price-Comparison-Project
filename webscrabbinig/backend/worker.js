require('dotenv').config();
const mongoose = require('mongoose');
const cron = require('node-cron');
const nodemailer = require('nodemailer');
const { spawn } = require('child_process');
const path = require('path');
const Product = require('./models/Product');

// 1. DATABASE CONNECTION
// Connects to your specific MongoDB Atlas Cluster
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ Worker: Connected to MongoDB'))
  .catch(err => console.error('❌ Worker: DB Connection Error:', err));

// 2. EMAIL CONFIGURATION
// Configures the sender email using credentials from .env
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER, // Your Gmail address
        pass: process.env.EMAIL_PASS  // Your Gmail App Password
    }
});

// 3. MAIN PRICE CHECK LOGIC
async function checkPrices() {
    console.log("------------------------------------------------");
    console.log(`⏰ Starting Scheduled Price Check: ${new Date().toLocaleString()}`);
    
    try {
        // Fetch all products that users are tracking
        const products = await Product.find();

        if (products.length === 0) {
            console.log("📭 No products to track yet.");
            return;
        }

        // Loop through each tracked product one by one
        for (const product of products) {
            console.log(`🔎 Checking: ${product.title} (${product.platform})...`);
            
            // Spawn the Python Scraper script
            // Pointing to: ../web/scraper.py
            const scriptPath = path.join(__dirname, '../web/scraper.py');
            const pythonProcess = spawn('python', [scriptPath, product.title]);

            let dataBuffer = '';

            // Collect data from Python script
            pythonProcess.stdout.on('data', (data) => {
                dataBuffer += data.toString();
            });

            // Handle errors from Python script
            pythonProcess.stderr.on('data', (data) => {
                console.error(`⚠️ Python Error (${product.title}): ${data}`);
            });

            // When Python script finishes...
            pythonProcess.on('close', async (code) => {
                try {
                    // Parse the JSON output from the scraper
                    const results = JSON.parse(dataBuffer);

                    // Find the exact item we are tracking (matching the platform)
                    const currentMatch = results.find(item => item.platform === product.platform);

                    if (currentMatch) {
                        const newPrice = currentMatch.price;
                        
                        // LOGIC: Only update Database if the price has CHANGED
                        // This saves space on your Free MongoDB Tier
                        if (newPrice !== product.currentPrice) {
                            console.log(`📉 Price UPDATE for ${product.title}: ₹${product.currentPrice} -> ₹${newPrice}`);
                            
                            // Update current price
                            product.currentPrice = newPrice;
                            
                            // Add to history
                            product.priceHistory.push({
                                price: newPrice,
                                date: new Date()
                            });

                            // Optimization: Keep only the last 50 price points to save DB space
                            if (product.priceHistory.length > 50) {
                                product.priceHistory.shift(); // Remove oldest
                            }
                        } else {
                            console.log(`✅ No change for ${product.title}`);
                        }

                        // Always update 'lastChecked' timestamp
                        product.lastChecked = new Date();
                        await product.save();

                        // ALERT LOGIC: Send email if price is below target
                        if (newPrice <= product.targetPrice) {
                            console.log(`🚀 TARGET MET! Sending alert to ${product.userEmail}`);
                            sendAlertEmail(product, newPrice, currentMatch.link);
                        }

                    } else {
                        console.log(`⚠️ Could not find ${product.title} on ${product.platform} during this scan.`);
                    }

                } catch (err) {
                    console.error(`❌ Error processing data for ${product.title}:`, err.message);
                }
            });
        }
    } catch (error) {
        console.error("❌ Fatal Error in Worker:", error);
    }
}

// 4. HELPER FUNCTION TO SEND EMAIL
async function sendAlertEmail(product, currentPrice, buyLink) {
    const mailOptions = {
        from: `"Price Tracker" <${process.env.EMAIL_USER}>`,
        to: product.userEmail,
        subject: `🔥 Price Drop Alert: ${product.title}`,
        html: `
            <div style="font-family: Arial, sans-serif; padding: 20px;">
                <h2 style="color: #d32f2f;">Price Drop Alert!</h2>
                <p>Great news! The product you are tracking has dropped below your target price.</p>
                
                <div style="border: 1px solid #ddd; padding: 15px; border-radius: 5px; background: #f9f9f9;">
                    <h3>${product.title}</h3>
                    <p><strong>Platform:</strong> ${product.platform}</p>
                    <p><strong>Target Price:</strong> ₹${product.targetPrice}</p>
                    <p style="font-size: 18px; color: #388e3c;"><strong>Current Price:</strong> ₹${currentPrice}</p>
                </div>
                
                <br>
                <a href="${buyLink}" style="background-color: #ff9900; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">Buy Now</a>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`📧 Email sent successfully to ${product.userEmail}`);
    } catch (error) {
        console.error("❌ Email failed to send:", error);
    }
}

// 5. SCHEDULER (CRON JOB)
// Runs every 12 hours. 
// Cron format: "Minute Hour Day Month DayOfWeek"
// "0 */12 * * *" means "At minute 0 past every 12th hour."
cron.schedule('0 */12 * * *', () => {
    checkPrices();
});

// Run once immediately on startup to verify it works
console.log("👷 Worker process started. Monitoring prices every 12 hours.");
checkPrices();
const cron = require('node-cron');
const nodemailer = require('nodemailer');
const Product = require('./models/Product');
const { spawn } = require('child_process');

// Email Setup (SMTP)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});

// Run every 6 hours (0 */6 * * *)
cron.schedule('0 */6 * * *', async () => {
  console.log('⏰ Checking tracked prices...');
  const products = await Product.find();

  for (const product of products) {
    const pythonProcess = spawn('python', ['../web/scraper.py', product.title]);
    
    pythonProcess.stdout.on('data', async (data) => {
      const results = JSON.parse(data.toString());
      const match = results.find(r => r.platform === product.platform);
      
      if (match && match.price <= product.targetPrice) {
        // Send Notification
        await transporter.sendMail({
          from: '"Price Tracker" <alerts@yourproject.com>',
          to: product.userEmail,
          subject: `🔥 Price Drop Alert: ${product.title}`,
          text: `The price for ${product.title} has dropped to ₹${match.price}! Buy it here: ${product.url}`
        });
        console.log(`📧 Alert sent to ${product.userEmail}`);
      }
    });
  }
});
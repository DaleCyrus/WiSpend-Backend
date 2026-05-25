require('dotenv').config();

const express          = require('express');
const cors             = require('cors');
const { initDatabase } = require('./database/db');

const authRoutes        = require('./routes/auth');
const userRoutes        = require('./routes/user');
const transactionRoutes = require('./routes/transactions');
const backupRoutes      = require('./routes/backup');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit:'10mb' })); // allow large backup payloads

app.use('/auth',         authRoutes);
app.use('/auth',         userRoutes);
app.use('/transactions', transactionRoutes);
app.use('/backup',       backupRoutes);

app.get('/', (req, res) => {
  res.json({
    success:  true,
    message:  'WiSpend API is running 🚀',
    version:  '1.0.0',
    features: ['auth', 'transactions', 'budget', 'cloud-backup'],
  });
});

app.use((req, res) => res.status(404).json({ success:false, message:'Route not found.' }));

initDatabase();
app.listen(PORT, () => {
  console.log(`✅ WiSpend backend running on http://localhost:${PORT}`);
  console.log(`☁️  Cloud backup: POST /backup  |  GET /restore/:uid`);
  console.log(`📧 Email: ${process.env.EMAIL_USER}`);
});

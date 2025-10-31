const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

// ---------- MongoDB Connection ----------
mongoose.connect('mongodb://localhost:27017/bankDB', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ Connected to MongoDB'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// ---------- Account Schema ----------
const accountSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  balance: { type: Number, required: true, default: 0 }
});

const Account = mongoose.model('Account', accountSchema);

// ---------- Create Sample Accounts (for testing) ----------
app.post('/create', async (req, res) => {
  const { username, balance } = req.body;

  try {
    const existing = await Account.findOne({ username });
    if (existing) {
      return res.status(400).json({ error: 'Account already exists' });
    }

    const newAccount = new Account({ username, balance });
    await newAccount.save();
    res.json({ message: 'Account created successfully', account: newAccount });
  } catch (err) {
    res.status(500).json({ error: 'Error creating account', details: err.message });
  }
});

// ---------- Transfer Money API ----------
app.post('/transfer', async (req, res) => {
  const { fromUser, toUser, amount } = req.body;

  // Validate input
  if (!fromUser || !toUser || !amount || amount <= 0) {
    return res.status(400).json({ error: 'Invalid input data' });
  }

  try {
    const sender = await Account.findOne({ username: fromUser });
    const receiver = await Account.findOne({ username: toUser });

    // Check if both accounts exist
    if (!sender) return res.status(404).json({ error: `Sender account (${fromUser}) not found` });
    if (!receiver) return res.status(404).json({ error: `Receiver account (${toUser}) not found` });

    // Check for sufficient balance
    if (sender.balance < amount) {
      return res.status(400).json({ error: 'Insufficient balance for transfer' });
    }

    // Perform updates (sequentially to ensure consistency)
    sender.balance -= amount;
    receiver.balance += amount;

    await sender.save();
    await receiver.save();

    res.json({
      message: '✅ Transfer successful',
      fromUser: { username: fromUser, newBalance: sender.balance },
      toUser: { username: toUser, newBalance: receiver.balance }
    });
  } catch (err) {
    res.status(500).json({ error: 'Error processing transfer', details: err.message });
  }
});

// ---------- Get All Accounts (for verification) ----------
app.get('/accounts', async (req, res) => {
  try {
    const accounts = await Account.find();
    res.json(accounts);
  } catch (err) {
    res.status(500).json({ error: 'Error fetching accounts' });
  }
});

// ---------- Start Server ----------
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

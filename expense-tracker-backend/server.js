const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/expense-tracker', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB Connected'))
.catch(err => console.log('MongoDB Error:', err));

// User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  budget: { type: Number, default: 5000 },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Expense Schema
const expenseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  category: { type: String, required: true },
  description: { type: String, required: true },
  date: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const Expense = mongoose.model('Expense', expenseSchema);

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token.' });
    }
    req.userId = user.id;
    next();
  });
};

// ==================== AUTH ROUTES ====================

// Register User
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = new User({
      name,
      email,
      password: hashedPassword
    });

    await user.save();

    // Create token
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        budget: user.budget
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Login User
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Create token
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        budget: user.budget
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Get Current User
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// ==================== USER ROUTES ====================

// Update Budget
app.put('/api/user/budget', authenticateToken, async (req, res) => {
  try {
    const { budget } = req.body;

    if (!budget || budget < 0) {
      return res.status(400).json({ error: 'Invalid budget amount' });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { budget },
      { new: true }
    ).select('-password');

    res.json({ message: 'Budget updated successfully', user });
  } catch (error) {
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// ==================== EXPENSE ROUTES ====================

// Get All Expenses
app.get('/api/expenses', authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate, category } = req.query;
    
    let query = { userId: req.userId };

    // Add filters if provided
    if (startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate };
    }
    if (category) {
      query.category = category;
    }

    const expenses = await Expense.find(query).sort({ createdAt: -1 });
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Get Single Expense
app.get('/api/expenses/:id', authenticateToken, async (req, res) => {
  try {
    const expense = await Expense.findOne({
      _id: req.params.id,
      userId: req.userId
    });

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json(expense);
  } catch (error) {
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Create Expense
app.post('/api/expenses', authenticateToken, async (req, res) => {
  try {
    const { amount, category, description, date } = req.body;

    // Validation
    if (!amount || !category || !description || !date) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (amount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }

    const expense = new Expense({
      userId: req.userId,
      amount,
      category,
      description,
      date
    });

    await expense.save();
    res.status(201).json({ message: 'Expense created successfully', expense });
  } catch (error) {
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Update Expense
app.put('/api/expenses/:id', authenticateToken, async (req, res) => {
  try {
    const { amount, category, description, date } = req.body;

    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { amount, category, description, date },
      { new: true, runValidators: true }
    );

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json({ message: 'Expense updated successfully', expense });
  } catch (error) {
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Delete Expense
app.delete('/api/expenses/:id', authenticateToken, async (req, res) => {
  try {
    const expense = await Expense.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId
    });

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// ==================== ANALYTICS ROUTES ====================

// Get Dashboard Statistics
app.get('/api/analytics/dashboard', authenticateToken, async (req, res) => {
  try {
    const expenses = await Expense.find({ userId: req.userId });
    const user = await User.findById(req.userId);

    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const remaining = user.budget - totalExpenses;

    // Category breakdown
    const categoryTotals = {};
    expenses.forEach(exp => {
      categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
    });

    // Find top category
    const topCategory = Object.entries(categoryTotals)
      .sort((a, b) => b[1] - a[1])[0] || ['None', 0];

    // Calculate unique days
    const uniqueDays = new Set(expenses.map(e => e.date)).size;
    const avgPerDay = uniqueDays > 0 ? totalExpenses / uniqueDays : 0;

    res.json({
      totalExpenses,
      remaining,
      budget: user.budget,
      percentUsed: (totalExpenses / user.budget) * 100,
      expenseCount: expenses.length,
      topCategory: topCategory[0],
      topCategoryAmount: topCategory[1],
      avgPerDay,
      categoryBreakdown: categoryTotals
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Get AI Insights
app.get('/api/analytics/insights', authenticateToken, async (req, res) => {
  try {
    const expenses = await Expense.find({ userId: req.userId });
    const user = await User.findById(req.userId);

    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const percentUsed = (totalExpenses / user.budget) * 100;

    // Category totals
    const categoryTotals = {};
    expenses.forEach(exp => {
      categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
    });

    const suggestions = [];

    // High category spending
    Object.entries(categoryTotals).forEach(([category, total]) => {
      if (total > user.budget * 0.4) {
        suggestions.push({
          type: 'warning',
          title: `High ${category} Spending`,
          message: `You've spent ${((total / totalExpenses) * 100).toFixed(0)}% of your expenses on ${category}.`,
          savings: (total * 0.2).toFixed(2)
        });
      }
    });

    // Budget alert
    if (percentUsed > 80) {
      suggestions.push({
        type: 'alert',
        title: 'Budget Alert',
        message: `You've used ${percentUsed.toFixed(0)}% of your monthly budget.`,
        savings: (user.budget * 0.1).toFixed(2)
      });
    }

    // Food spending
    if (categoryTotals.Food > user.budget * 0.3) {
      suggestions.push({
        type: 'tip',
        title: 'Food Spending Optimization',
        message: 'Consider meal prepping or cooking at home more often.',
        savings: (categoryTotals.Food * 0.25).toFixed(2)
      });
    }

    if (suggestions.length === 0) {
      suggestions.push({
        type: 'success',
        title: 'Great Job!',
        message: 'Your spending is well-balanced.',
        savings: '0'
      });
    }

    res.json({ suggestions });
  } catch (error) {
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running', timestamp: new Date() });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
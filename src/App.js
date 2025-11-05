import React, { useState, useEffect } from 'react';
import { PlusCircle, TrendingDown, TrendingUp, DollarSign, Calendar, Tag, Trash2, Lightbulb, PieChart, BarChart3, LogOut, User } from 'lucide-react';

const API_URL = 'http://localhost:5004/api';

export default function ExpenseTracker() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [budget, setBudget] = useState(5000);
  const [view, setView] = useState('dashboard');
  const [authView, setAuthView] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [insights, setInsights] = useState([]);

  const [authData, setAuthData] = useState({
    name: '',
    email: '',
    password: ''
  });

  const categories = ['Food', 'Transport', 'Entertainment', 'Shopping', 'Bills', 'Health', 'Other'];
  const categoryColors = {
    Food: 'bg-orange-500',
    Transport: 'bg-blue-500',
    Entertainment: 'bg-purple-500',
    Shopping: 'bg-pink-500',
    Bills: 'bg-red-500',
    Health: 'bg-green-500',
    Other: 'bg-gray-500'
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchUserData();
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchExpenses();
      fetchInsights();
    }
  }, [isAuthenticated]);

  const fetchUserData = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data);
        setBudget(data.budget);
        setIsAuthenticated(true);
      } else {
        localStorage.removeItem('token');
      }
    } catch (err) {
      console.error('Error fetching user:', err);
    }
  };

  const fetchExpenses = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/expenses`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setExpenses(data);
      }
    } catch (err) {
      console.error('Error fetching expenses:', err);
    }
  };

  const fetchInsights = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/analytics/insights`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setInsights(data.suggestions);
      }
    } catch (err) {
      console.error('Error fetching insights:', err);
    }
  };

  const handleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: authData.email,
          password: authData.password
        })
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('token', data.token);
        setUser(data.user);
        setBudget(data.user.budget);
        setIsAuthenticated(true);
        setAuthData({ name: '', email: '', password: '' });
      } else {
        setError(data.error || 'Login failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(authData)
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('token', data.token);
        setUser(data.user);
        setBudget(data.user.budget);
        setIsAuthenticated(true);
        setAuthData({ name: '', email: '', password: '' });
      } else {
        setError(data.error || 'Registration failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsAuthenticated(false);
    setUser(null);
    setExpenses([]);
    setView('dashboard');
  };

  const addExpense = async () => {
    if (!amount || !description) {
      setError('Please fill all fields');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/expenses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: parseFloat(amount),
          category,
          description,
          date
        })
      });

      if (response.ok) {
        setAmount('');
        setDescription('');
        setDate(new Date().toISOString().split('T')[0]);
        fetchExpenses();
        fetchInsights();
        setView('dashboard');
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to add expense');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const deleteExpense = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/expenses/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        fetchExpenses();
        fetchInsights();
      }
    } catch (err) {
      console.error('Error deleting expense:', err);
    }
  };

  const updateBudget = async (newBudget) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/user/budget`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ budget: parseFloat(newBudget) })
      });

      if (response.ok) {
        setBudget(parseFloat(newBudget));
        fetchInsights();
      }
    } catch (err) {
      console.error('Error updating budget:', err);
    }
  };

  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const remaining = budget - totalExpenses;
  const percentUsed = (totalExpenses / budget) * 100;

  const getCategoryTotal = (cat) => {
    return expenses.filter(exp => exp.category === cat).reduce((sum, exp) => sum + exp.amount, 0);
  };

  const getTopCategory = () => {
    const totals = categories.map(cat => ({
      category: cat,
      total: getCategoryTotal(cat)
    })).filter(item => item.total > 0);
    
    return totals.sort((a, b) => b.total - a.total)[0] || { category: 'None', total: 0 };
  };

  const recentExpenses = expenses.slice(0, 5);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-2">
              Smart Expense Tracker
            </h1>
            <p className="text-gray-600">Track, Analyze, and Save Smarter</p>
          </div>

          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setAuthView('login')}
              className={`flex-1 py-2 rounded-lg font-medium transition-all ${
                authView === 'login'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              Login
            </button>
            <button
              onClick={() => setAuthView('register')}
              className={`flex-1 py-2 rounded-lg font-medium transition-all ${
                authView === 'register'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {authView === 'register' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
                <input
                  type="text"
                  value={authData.name}
                  onChange={(e) => setAuthData({ ...authData, name: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none"
                  placeholder="John Doe"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <input
                type="email"
                value={authData.email}
                onChange={(e) => setAuthData({ ...authData, email: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none"
                placeholder="john@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
              <input
                type="password"
                value={authData.password}
                onChange={(e) => setAuthData({ ...authData, password: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none"
                placeholder="••••••••"
              />
            </div>

            <button
              onClick={authView === 'login' ? handleLogin : handleRegister}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg disabled:opacity-50"
            >
              {loading ? 'Please wait...' : authView === 'login' ? 'Login' : 'Register'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-100">
      <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl sm:text-5xl font-bold text-gray-800 mb-2">
              Smart Expense Tracker
            </h1>
            <p className="text-gray-600">Welcome back, {user?.name}!</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg hover:bg-gray-50 transition-colors"
          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {['dashboard', 'add', 'analytics', 'insights'].map((tab) => (
            <button
              key={tab}
              onClick={() => setView(tab)}
              className={`px-6 py-2 rounded-full font-medium transition-all whitespace-nowrap ${
                view === tab
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            {error}
          </div>
        )}

        {view === 'dashboard' && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 bg-white rounded-3xl shadow-xl p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Budget Overview</h2>
                  <p className="text-gray-500">Monthly Budget: ₹{budget}</p>
                </div>
                <button
                  onClick={() => {
                    const newBudget = prompt('Enter your monthly budget:', budget);
                    if (newBudget) updateBudget(newBudget);
                  }}
                  className="px-4 py-2 bg-indigo-100 text-indigo-600 rounded-lg hover:bg-indigo-200 transition-colors"
                >
                  Edit
                </button>
              </div>

              <div className="relative pt-4">
                <div className="h-8 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      percentUsed > 90 ? 'bg-red-500' : percentUsed > 70 ? 'bg-yellow-500' : 'bg-green-500'
                    }`}
                    style={{ width: `${Math.min(percentUsed, 100)}%` }}
                  />
                </div>
                <p className="text-center mt-2 text-sm text-gray-600">
                  {percentUsed.toFixed(1)}% Used
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-2xl">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingDown className="text-red-600" size={20} />
                    <span className="text-sm text-gray-600">Total Spent</span>
                  </div>
                  <p className="text-2xl font-bold text-red-600">₹{totalExpenses.toFixed(2)}</p>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-2xl">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="text-green-600" size={20} />
                    <span className="text-sm text-gray-600">Remaining</span>
                  </div>
                  <p className="text-2xl font-bold text-green-600">₹{remaining.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-xl p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Quick Stats</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-purple-50 rounded-xl">
                  <span className="text-gray-600">Total Expenses</span>
                  <span className="font-bold text-purple-600">{expenses.length}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-xl">
                  <span className="text-gray-600">Top Category</span>
                  <span className="font-bold text-blue-600">{getTopCategory().category}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-orange-50 rounded-xl">
                  <span className="text-gray-600">Avg per Day</span>
                  <span className="font-bold text-orange-600">
                    ₹{(totalExpenses / Math.max(1, new Set(expenses.map(e => e.date)).size)).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-3 bg-white rounded-3xl shadow-xl p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Recent Expenses</h3>
              {recentExpenses.length === 0 ? (
                <p className="text-center text-gray-500 py-8">No expenses yet. Add your first expense!</p>
              ) : (
                <div className="space-y-3">
                  {recentExpenses.map((exp) => (
                    <div key={exp._id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                      <div className="flex items-center gap-4 flex-1">
                        <div className={`w-12 h-12 ${categoryColors[exp.category]} rounded-xl flex items-center justify-center`}>
                          <Tag className="text-white" size={20} />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-800">{exp.description}</p>
                          <div className="flex gap-4 text-sm text-gray-500 mt-1">
                            <span>{exp.category}</span>
                            <span>{exp.date}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className="text-lg font-bold text-gray-800">₹{exp.amount.toFixed(2)}</p>
                        <button
                          onClick={() => deleteExpense(exp._id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {view === 'add' && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-3xl shadow-xl p-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Add New Expense</h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Amount (₹)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="number"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setCategory(cat)}
                        className={`p-3 rounded-xl font-medium transition-all ${
                          category === cat
                            ? `${categoryColors[cat]} text-white shadow-lg scale-105`
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none"
                    placeholder="e.g., Grocery shopping"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  onClick={addExpense}
                  disabled={loading}
                  className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <PlusCircle size={20} />
                  {loading ? 'Adding...' : 'Add Expense'}
                </button>
              </div>
            </div>
          </div>
        )}

        {view === 'analytics' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="bg-white rounded-3xl shadow-xl p-6">
              <div className="flex items-center gap-2 mb-6">
                <PieChart className="text-indigo-600" size={24} />
                <h2 className="text-2xl font-bold text-gray-800">Category Breakdown</h2>
              </div>
              <div className="space-y-4">
                {categories.map((cat) => {
                  const total = getCategoryTotal(cat);
                  const percent = totalExpenses > 0 ? (total / totalExpenses) * 100 : 0;
                  return total > 0 ? (
                    <div key={cat}>
                      <div className="flex justify-between mb-2">
                        <span className="font-medium text-gray-700">{cat}</span>
                        <span className="font-bold text-gray-800">₹{total.toFixed(2)}</span>
                      </div>
                      <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${categoryColors[cat]} transition-all duration-500`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <p className="text-sm text-gray-500 mt-1">{percent.toFixed(1)}% of total</p>
                    </div>
                  ) : null;
                })}
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-xl p-6">
              <div className="flex items-center gap-2 mb-6">
                <BarChart3 className="text-indigo-600" size={24} />
                <h2 className="text-2xl font-bold text-gray-800">All Expenses</h2>
              </div>
              <div className="max-h-96 overflow-y-auto space-y-3">
                {expenses.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No expenses to display</p>
                ) : (
                  expenses.map((exp) => (
                    <div key={exp._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <div className="flex items-center gap-3 flex-1">
                        <div className={`w-10 h-10 ${categoryColors[exp.category]} rounded-lg flex items-center justify-center flex-shrink-0`}>
                          <Tag className="text-white" size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-800 truncate">{exp.description}</p>
                          <p className="text-xs text-gray-500">{exp.date}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-gray-800 whitespace-nowrap">₹{exp.amount.toFixed(2)}</p>
                        <button
                          onClick={() => deleteExpense(exp._id)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {view === 'insights' && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-3xl shadow-xl p-8">
              <div className="flex items-center gap-3 mb-6">
                <Lightbulb className="text-yellow-500" size={32} />
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Smart Savings Insights</h2>
                  <p className="text-gray-600">AI-powered suggestions to optimize your spending</p>
                </div>
              </div>

              {insights.length === 0 ? (
                <div className="text-center py-12">
                  <Lightbulb className="mx-auto text-gray-300 mb-4" size={48} />
                  <p className="text-gray-500">No insights available yet. Add some expenses to get personalized suggestions!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {insights.map((suggestion, idx) => {
                    const colors = {
                      warning: 'from-yellow-50 to-orange-50 border-yellow-200',
                      alert: 'from-red-50 to-pink-50 border-red-200',
                      tip: 'from-blue-50 to-indigo-50 border-blue-200',
                      info: 'from-purple-50 to-pink-50 border-purple-200',
                      success: 'from-green-50 to-emerald-50 border-green-200'
                    };
                    const icons = {
                      warning: '⚠️',
                      alert: '🚨',
                      tip: '💡',
                      info: 'ℹ️',
                      success: '✅'
                    };

                    return (
                      <div key={idx} className={`bg-gradient-to-r ${colors[suggestion.type]} border-2 rounded-2xl p-6`}>
                        <div className="flex items-start gap-4">
                          <span className="text-3xl">{icons[suggestion.type]}</span>
                          <div className="flex-1">
                            <h3 className="text-lg font-bold text-gray-800 mb-2">{suggestion.title}</h3>
                            <p className="text-gray-700 mb-3">{suggestion.message}</p>
                            {suggestion.savings && suggestion.savings !== '0' && (
                              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full">
                                <TrendingUp className="text-green-600" size={16} />
                                <span className="text-sm font-semibold text-green-600">
                                  Potential Savings: ₹{suggestion.savings}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
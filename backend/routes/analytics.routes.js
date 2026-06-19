const express = require("express");
const Income = require("../models/Income");
const Expense = require("../models/Expense");
const Budget = require("../models/Budget");
const protect = require("../middleware/auth");

const router = express.Router();
router.use(protect);

function currentMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return { start, end };
}


router.get("/summary", async (req, res) => {
  try {
    const userId = req.user._id;
    const { start, end } = currentMonthRange();

    const [totalIncomeAgg] = await Income.aggregate([
      { $match: { user: userId } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    const [totalExpenseAgg] = await Expense.aggregate([
      { $match: { user: userId } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    const [monthlyIncomeAgg] = await Income.aggregate([
      { $match: { user: userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    const [monthlyExpenseAgg] = await Expense.aggregate([
      { $match: { user: userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    const totalIncome = totalIncomeAgg?.total || 0;
    const totalExpense = totalExpenseAgg?.total || 0;
    const monthlyIncome = monthlyIncomeAgg?.total || 0;
    const monthlyExpense = monthlyExpenseAgg?.total || 0;

    const totalBalance = totalIncome - totalExpense;
    const savings = monthlyIncome - monthlyExpense;

    const budgets = await Budget.find({
      user: userId,
      month: new Date().toISOString().slice(0, 7),
    });
    const totalBudgetLimit = budgets.reduce((sum, b) => sum + b.limit, 0);
    const budgetUtilization =
      totalBudgetLimit > 0 ? Math.round((monthlyExpense / totalBudgetLimit) * 100) : 0;

    res.json({
      totalBalance,
      monthlyIncome,
      monthlyExpense,
      savings,
      budgetUtilization,
    });
  } catch (err) {
    res.status(500).json({ message: "Could not load summary", error: err.message });
  }
});


router.get("/trend", async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [incomeByMonth, expenseByMonth] = await Promise.all([
      Income.aggregate([
        { $match: { user: userId, date: { $gte: start } } },
        {
          $group: {
            _id: { y: { $year: "$date" }, m: { $month: "$date" } },
            total: { $sum: "$amount" },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { user: userId, date: { $gte: start } } },
        {
          $group: {
            _id: { y: { $year: "$date" }, m: { $month: "$date" } },
            total: { $sum: "$amount" },
          },
        },
      ]),
    ]);

    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ y: d.getFullYear(), m: d.getMonth() + 1, label: d.toLocaleString("default", { month: "short" }) });
    }

    const findTotal = (arr, y, m) => {
      const hit = arr.find((x) => x._id.y === y && x._id.m === m);
      return hit ? hit.total : 0;
    };

    const labels = months.map((mo) => mo.label);
    const income = months.map((mo) => findTotal(incomeByMonth, mo.y, mo.m));
    const expense = months.map((mo) => findTotal(expenseByMonth, mo.y, mo.m));

    res.json({ labels, income, expense });
  } catch (err) {
    res.status(500).json({ message: "Could not load trend", error: err.message });
  }
});


router.get("/breakdown", async (req, res) => {
  try {
    const userId = req.user._id;
    const match = { user: userId };

    if (req.query.scope === "month") {
      const { start, end } = currentMonthRange();
      match.date = { $gte: start, $lt: end };
    }

    const breakdown = await Expense.aggregate([
      { $match: match },
      { $group: { _id: "$category", total: { $sum: "$amount" } } },
      { $sort: { total: -1 } },
    ]);

    res.json({
      breakdown: breakdown.map((b) => ({ category: b._id, total: b.total })),
    });
  } catch (err) {
    res.status(500).json({ message: "Could not load breakdown", error: err.message });
  }
});

module.exports = router;

const express = require("express");
const Budget = require("../models/Budget");
const Expense = require("../models/Expense");
const protect = require("../middleware/auth");

const router = express.Router();
router.use(protect);

function monthRange(month) {
  
  const [y, m] = month.split("-").map(Number);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 1);
  return { start, end };
}

router.get("/", async (req, res) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const budgets = await Budget.find({ user: req.user._id, month });

    const { start, end } = monthRange(month);
    const spendByCategory = await Expense.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: start, $lt: end },
        },
      },
      { $group: { _id: "$category", spent: { $sum: "$amount" } } },
    ]);

    const spendMap = {};
    spendByCategory.forEach((s) => (spendMap[s._id] = s.spent));

    const result = budgets.map((b) => {
      const spent = spendMap[b.category] || 0;
      const utilization = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
      return {
        ...b.toObject(),
        spent,
        utilization,
        remaining: Math.max(0, b.limit - spent),
      };
    });

    res.json({ month, budgets: result });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch budgets", error: err.message });
  }
});


router.post("/", async (req, res) => {
  try {
    const { category, limit, month } = req.body;
    const budget = await Budget.create({ user: req.user._id, category, limit, month });
    res.status(201).json({ budget });
  } catch (err) {
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ message: "A budget for this category and month already exists" });
    }
    res.status(400).json({ message: "Could not create budget", error: err.message });
  }
});


router.put("/:id", async (req, res) => {
  try {
    const budget = await Budget.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!budget) return res.status(404).json({ message: "Budget not found" });
    res.json({ budget });
  } catch (err) {
    res.status(400).json({ message: "Could not update budget", error: err.message });
  }
});


router.delete("/:id", async (req, res) => {
  try {
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!budget) return res.status(404).json({ message: "Budget not found" });
    res.json({ message: "Budget deleted" });
  } catch (err) {
    res.status(500).json({ message: "Could not delete budget", error: err.message });
  }
});

module.exports = router;

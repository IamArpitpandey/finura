const express = require("express");
const User = require("../models/User");
const Income = require("../models/Income");
const Expense = require("../models/Expense");
const protect = require("../middleware/auth");
const requireAdmin = require("../middleware/admin");

const router = express.Router();
router.use(protect, requireAdmin);

router.get("/stats", async (req, res) => {
  try {
    const [userCount, incomeAgg, expenseAgg, recentUsers] = await Promise.all([
      User.countDocuments(),
      Income.aggregate([{ $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }]),
      Expense.aggregate([{ $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }]),
      User.find().sort({ createdAt: -1 }).limit(5).select("fullName email role createdAt"),
    ]);

    res.json({
      totalUsers: userCount,
      totalIncomeRecorded: incomeAgg[0]?.total || 0,
      totalIncomeEntries: incomeAgg[0]?.count || 0,
      totalExpenseRecorded: expenseAgg[0]?.total || 0,
      totalExpenseEntries: expenseAgg[0]?.count || 0,
      recentUsers,
    });
  } catch (err) {
    res.status(500).json({ message: "Could not load platform stats", error: err.message });
  }
});

router.get("/users", async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ users: users.map((u) => u.toSafeObject()) });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch users", error: err.message });
  }
});

router.put("/users/:id/role", async (req, res) => {
  try {
    const { role } = req.body;
    if (!["admin", "user"].includes(role)) {
      return res.status(400).json({ message: "Role must be 'admin' or 'user'" });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ user: user.toSafeObject() });
  } catch (err) {
    res.status(400).json({ message: "Could not update role", error: err.message });
  }
});

router.delete("/users/:id", async (req, res) => {
  try {
    if (req.params.id === String(req.user._id)) {
      return res.status(400).json({ message: "You cannot delete your own account here" });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    await Promise.all([
      Income.deleteMany({ user: user._id }),
      Expense.deleteMany({ user: user._id }),
    ]);

    res.json({ message: "User removed" });
  } catch (err) {
    res.status(500).json({ message: "Could not delete user", error: err.message });
  }
});

module.exports = router;

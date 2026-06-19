const express = require("express");
const Expense = require("../models/Expense");
const protect = require("../middleware/auth");

const router = express.Router();
router.use(protect);


router.get("/", async (req, res) => {
  try {
    const entries = await Expense.find({ user: req.user._id }).sort({ date: -1 });
    res.json({ entries });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch expenses", error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { amount, category, description, date } = req.body;
    const entry = await Expense.create({
      user: req.user._id,
      amount,
      category,
      description,
      date,
    });
    res.status(201).json({ entry });
  } catch (err) {
    res.status(400).json({ message: "Could not add expense", error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const entry = await Expense.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!entry) return res.status(404).json({ message: "Expense not found" });
    res.json({ entry });
  } catch (err) {
    res.status(400).json({ message: "Could not update expense", error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const entry = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!entry) return res.status(404).json({ message: "Expense not found" });
    res.json({ message: "Expense deleted" });
  } catch (err) {
    res.status(500).json({ message: "Could not delete expense", error: err.message });
  }
});

module.exports = router;

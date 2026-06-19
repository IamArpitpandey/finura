const express = require("express");
const Income = require("../models/Income");
const protect = require("../middleware/auth");

const router = express.Router();
router.use(protect);

router.get("/", async (req, res) => {
  try {
    const entries = await Income.find({ user: req.user._id }).sort({ date: -1 });
    res.json({ entries });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch income entries", error: err.message });
  }
});


router.post("/", async (req, res) => {
  try {
    const { amount, source, category, date, notes } = req.body;
    const entry = await Income.create({
      user: req.user._id,
      amount,
      source,
      category,
      date,
      notes,
    });
    res.status(201).json({ entry });
  } catch (err) {
    res.status(400).json({ message: "Could not add income", error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const entry = await Income.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!entry) return res.status(404).json({ message: "Income entry not found" });
    res.json({ entry });
  } catch (err) {
    res.status(400).json({ message: "Could not update income", error: err.message });
  }
});


router.delete("/:id", async (req, res) => {
  try {
    const entry = await Income.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!entry) return res.status(404).json({ message: "Income entry not found" });
    res.json({ message: "Income entry deleted" });
  } catch (err) {
    res.status(500).json({ message: "Could not delete income", error: err.message });
  }
});

module.exports = router;

const express = require("express");
const Goal = require("../models/Goal");
const protect = require("../middleware/auth");

const router = express.Router();
router.use(protect);

router.get("/", async (req, res) => {
  try {
    const goals = await Goal.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ goals });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch goals", error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { title, targetAmount, savedAmount, deadline, icon } = req.body;
    const goal = await Goal.create({
      user: req.user._id,
      title,
      targetAmount,
      savedAmount,
      deadline,
      icon,
    });
    res.status(201).json({ goal });
  } catch (err) {
    res.status(400).json({ message: "Could not create goal", error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!goal) return res.status(404).json({ message: "Goal not found" });
    res.json({ goal });
  } catch (err) {
    res.status(400).json({ message: "Could not update goal", error: err.message });
  }
});


router.post("/:id/contribute", async (req, res) => {
  try {
    const { amount } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "Contribution amount must be greater than 0" });
    }
    const goal = await Goal.findOne({ _id: req.params.id, user: req.user._id });
    if (!goal) return res.status(404).json({ message: "Goal not found" });

    goal.savedAmount = Math.min(goal.targetAmount, goal.savedAmount + Number(amount));
    await goal.save();
    res.json({ goal });
  } catch (err) {
    res.status(400).json({ message: "Could not update goal", error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!goal) return res.status(404).json({ message: "Goal not found" });
    res.json({ message: "Goal deleted" });
  } catch (err) {
    res.status(500).json({ message: "Could not delete goal", error: err.message });
  }
});

module.exports = router;

const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const { queries } = require('../database/db');
router.use(auth);

router.post('/add', (req, res) => {
  try {
    const { description, amount, date, category, predictedCategory, confidenceScore } = req.body;
    if (!description || !amount || !date || !category) return res.status(400).json({ success:false, message:'Missing required fields.' });
    queries.addTransaction({ userId:req.user.user_id, description:description.trim(), amount, date, category, predictedCategory, confidenceScore });
    return res.status(201).json({ success:true, message:'Transaction saved.' });
  } catch (err) { return res.status(500).json({ success:false, message:'Server error.' }); }
});

router.get('/', (req, res) => {
  try { return res.status(200).json({ success:true, transactions:queries.getTransactions(req.user.user_id) }); }
  catch (err) { return res.status(500).json({ success:false, message:'Server error.' }); }
});

router.get('/monthly', (req, res) => {
  try {
    const { year, month } = req.query;
    if (!year || !month) return res.status(400).json({ success:false, message:'year and month required.' });
    const pattern = `${year}-${String(month).padStart(2,'0')}%`;
    return res.status(200).json({ success:true, transactions:queries.getMonthlyTransactions(req.user.user_id, pattern) });
  } catch (err) { return res.status(500).json({ success:false, message:'Server error.' }); }
});

router.get('/weekly', (req, res) => {
  try { return res.status(200).json({ success:true, transactions:queries.getWeeklyTransactions(req.user.user_id) }); }
  catch (err) { return res.status(500).json({ success:false, message:'Server error.' }); }
});

router.delete('/:id', (req, res) => {
  try {
    const result = queries.deleteTransaction(req.params.id, req.user.user_id);
    if (result.changes === 0) return res.status(404).json({ success:false, message:'Transaction not found.' });
    return res.status(200).json({ success:true, message:'Transaction deleted.' });
  } catch (err) { return res.status(500).json({ success:false, message:'Server error.' }); }
});

router.post('/budget', (req, res) => {
  try {
    const { amount, month, year } = req.body;
    if (!amount || !month || !year) return res.status(400).json({ success:false, message:'amount, month and year required.' });
    queries.setBudget(req.user.user_id, amount, parseInt(month), parseInt(year));
    return res.status(200).json({ success:true, message:'Budget saved.' });
  } catch (err) { return res.status(500).json({ success:false, message:'Server error.' }); }
});

router.get('/budget', (req, res) => {
  try {
    const { month, year } = req.query;
    if (!month || !year) return res.status(400).json({ success:false, message:'month and year required.' });
    return res.status(200).json({ success:true, budget:queries.getBudget(req.user.user_id, parseInt(month), parseInt(year)) });
  } catch (err) { return res.status(500).json({ success:false, message:'Server error.' }); }
});

module.exports = router;

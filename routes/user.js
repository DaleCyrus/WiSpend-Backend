const express = require('express');
const bcrypt  = require('bcryptjs');
const router  = express.Router();
const auth    = require('../middleware/auth');
const { queries } = require('../database/db');
router.use(auth);

router.post('/update-username', (req, res) => {
  try {
    const { newUsername } = req.body;
    if (!newUsername) return res.status(400).json({ success:false, message:'New username required.' });
    const trimmed = newUsername.toLowerCase().trim();
    if (trimmed.length < 4) return res.status(400).json({ success:false, message:'Username must be at least 4 characters.' });
    const existing = queries.findByUsername(trimmed);
    if (existing && existing.user_id !== req.user.user_id) return res.status(409).json({ success:false, message:'Username already taken.' });
    queries.updateUsername(req.user.user_id, trimmed);
    return res.status(200).json({ success:true, message:'Username updated.' });
  } catch (err) { return res.status(500).json({ success:false, message:'Server error.' }); }
});

router.post('/change-password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ success:false, message:'Both passwords required.' });
    if (newPassword.length < 6) return res.status(400).json({ success:false, message:'Password too short.' });
    const user = queries.findById(req.user.user_id);
    if (!user) return res.status(404).json({ success:false, message:'User not found.' });
    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) return res.status(401).json({ success:false, message:'Current password is incorrect.' });
    const hashed = await bcrypt.hash(newPassword, 10);
    queries.updatePassword(req.user.user_id, hashed);
    return res.status(200).json({ success:true, message:'Password changed.' });
  } catch (err) { return res.status(500).json({ success:false, message:'Server error.' }); }
});

module.exports = router;

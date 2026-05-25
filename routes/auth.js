const express = require('express');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const router  = express.Router();
const { queries } = require('../database/db');

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ success:false, message:'Username and password required.' });
    const user = queries.findByUsername(username);
    if (!user) return res.status(401).json({ success:false, message:'Incorrect username or password.' });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ success:false, message:'Incorrect username or password.' });
    const token = jwt.sign({ user_id:user.user_id, username:user.username }, process.env.JWT_SECRET, { expiresIn:'30d' });
    return res.status(200).json({ success:true, token, user:{ user_id:user.user_id, name:user.name, username:user.username } });
  } catch (err) { console.error(err); return res.status(500).json({ success:false, message:'Server error.' }); }
});

module.exports = router;

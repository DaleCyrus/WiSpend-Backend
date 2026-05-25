// ─────────────────────────────────────────────────────────
//  routes/backup.js
//  Cloud backup & restore — no JWT needed, UID is the key.
//
//  POST /backup              → save all user data by UID
//  GET  /backup/status/:uid  → check if backup exists
//  GET  /restore/:uid        → retrieve backup by UID
// ─────────────────────────────────────────────────────────

const express = require('express');
const router  = express.Router();
const { db }  = require('../database/db');

function getBackups() {
  if (!db.has('backups').value()) db.set('backups', {}).write();
  return db.get('backups');
}

// ── POST /backup ──────────────────────────────────────────
router.post('/', (req, res) => {
  try {
    const { uid, user, transactions, budgets, extra_income } = req.body;
    if (!uid) return res.status(400).json({ success:false, message:'UID is required.' });

    const backed_up_at = new Date().toISOString();
    getBackups().set(uid, {
      uid,
      user:         user         || {},
      transactions: transactions || [],
      budgets:      budgets      || [],
      extra_income: extra_income || [],
      backed_up_at,
    }).write();

    const txCount = (transactions || []).length;
    const budCount = (budgets || []).length;
    const exCount  = (extra_income || []).length;

    console.log(`☁️  Backup saved — UID: ${uid} | ${txCount} transactions | ${budCount} budgets | ${exCount} extra income`);

    return res.status(200).json({
      success:      true,
      message:      `Backup saved. ${txCount} transactions, ${budCount} budgets, ${exCount} extra income entries.`,
      backed_up_at,
      summary: { transactions:txCount, budgets:budCount, extra_income:exCount },
    });
  } catch (err) {
    console.error('Backup error:', err);
    return res.status(500).json({ success:false, message:'Server error during backup.' });
  }
});

// ── GET /backup/status/:uid ───────────────────────────────
router.get('/status/:uid', (req, res) => {
  try {
    const backup = getBackups().get(req.params.uid).value();
    if (!backup) return res.status(200).json({ success:true, exists:false, message:'No backup found.' });
    return res.status(200).json({
      success:      true,
      exists:       true,
      backed_up_at: backup.backed_up_at,
      summary: {
        transactions: (backup.transactions || []).length,
        budgets:      (backup.budgets      || []).length,
        extra_income: (backup.extra_income || []).length,
      },
    });
  } catch (err) { return res.status(500).json({ success:false, message:'Server error.' }); }
});

// ── GET /restore/:uid ─────────────────────────────────────
router.get('/restore/:uid', (req, res) => {
  try {
    const backup = getBackups().get(req.params.uid).value();
    if (!backup) return res.status(404).json({ success:false, message:'No backup found for this UID.' });
    return res.status(200).json({
      success:      true,
      message:      'Backup found. Ready to restore.',
      backed_up_at: backup.backed_up_at,
      data: {
        user:         backup.user         || {},
        transactions: backup.transactions || [],
        budgets:      backup.budgets      || [],
        extra_income: backup.extra_income || [],
      },
    });
  } catch (err) { return res.status(500).json({ success:false, message:'Server error during restore.' }); }
});

module.exports = router;

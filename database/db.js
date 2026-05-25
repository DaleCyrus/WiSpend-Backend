const low      = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path     = require('path');

const adapter = new FileSync(path.join(__dirname, '../data.json'));
const db      = low(adapter);

function initDatabase() {
  db.defaults({ users:[], transactions:[], budgets:[], backups:{} }).write();
  console.log('✅ Database initialized (data.json)');
}

function nextId(collection) {
  const items = db.get(collection).value();
  if (!items.length) return 1;
  return Math.max(...items.map(i => i.id || 0)) + 1;
}

const queries = {
  createUser({ name, username, password }) {
    const id = nextId('users');
    db.get('users').push({ id, user_id:id, name, username:username.toLowerCase(), password, created_at:new Date().toISOString() }).write();
    return { lastInsertRowid: id };
  },
  findByUsername(username) { return db.get('users').find({ username:username.toLowerCase() }).value() || null; },
  findById(userId) { return db.get('users').find({ user_id:Number(userId) }).value() || null; },
  updateUsername(userId, newUsername) { db.get('users').find({ user_id:Number(userId) }).assign({ username:newUsername.toLowerCase() }).write(); },
  updatePassword(userId, newPassword) { db.get('users').find({ user_id:Number(userId) }).assign({ password:newPassword }).write(); },
  addTransaction({ userId, description, amount, date, category, predictedCategory, confidenceScore }) {
    const id = nextId('transactions');
    db.get('transactions').push({ id, transaction_id:id, user_id:Number(userId), description, amount:parseFloat(amount), date, category, predicted_category:predictedCategory||null, confidence_score:confidenceScore||null, created_at:new Date().toISOString() }).write();
    return { lastInsertRowid: id };
  },
  getTransactions(userId) { return db.get('transactions').filter({ user_id:Number(userId) }).sortBy('created_at').reverse().value(); },
  getMonthlyTransactions(userId, pattern) {
    const prefix = pattern.replace('%','');
    return db.get('transactions').filter(t => t.user_id===Number(userId) && t.date.startsWith(prefix)).sortBy('date').reverse().value();
  },
  getWeeklyTransactions(userId) {
    const cutoff = new Date(); cutoff.setDate(cutoff.getDate()-6);
    const cutoffStr = cutoff.toISOString().split('T')[0];
    return db.get('transactions').filter(t => t.user_id===Number(userId) && t.date>=cutoffStr).sortBy('date').value();
  },
  deleteTransaction(transactionId, userId) {
    const before = db.get('transactions').value().length;
    db.get('transactions').remove({ transaction_id:Number(transactionId), user_id:Number(userId) }).write();
    return { changes: before - db.get('transactions').value().length };
  },
  setBudget(userId, amount, month, year) {
    const existing = db.get('budgets').find({ user_id:Number(userId), month, year }).value();
    if (existing) { db.get('budgets').find({ user_id:Number(userId), month, year }).assign({ amount:parseFloat(amount) }).write(); }
    else { db.get('budgets').push({ id:nextId('budgets'), user_id:Number(userId), amount:parseFloat(amount), month, year }).write(); }
  },
  getBudget(userId, month, year) { return db.get('budgets').find({ user_id:Number(userId), month, year }).value() || null; },
};

module.exports = { db, initDatabase, queries };

const nodemailer = require('nodemailer');
const otpStore   = new Map();
const OTP_EXPIRES_MS = parseInt(process.env.OTP_EXPIRES_MS) || 300000;

const transporter = nodemailer.createTransport({ service:'gmail', auth:{ user:process.env.EMAIL_USER, pass:process.env.EMAIL_PASS } });

function generateOTP() { return Math.floor(100000 + Math.random() * 900000).toString(); }
function storeOTP(email, code, purpose) { otpStore.set(email, { code, purpose, expiresAt:Date.now()+OTP_EXPIRES_MS }); }

function verifyOTP(email, code, purpose) {
  const entry = otpStore.get(email);
  if (!entry) return { valid:false, message:'No OTP found. Please request a new one.' };
  if (Date.now() > entry.expiresAt) { otpStore.delete(email); return { valid:false, message:'OTP has expired.' }; }
  if (entry.purpose !== purpose) return { valid:false, message:'Invalid OTP purpose.' };
  if (entry.code !== code) return { valid:false, message:'Incorrect OTP.' };
  otpStore.delete(email);
  return { valid:true };
}

async function sendRegistrationOTP(email, name) {
  const code = generateOTP();
  storeOTP(email, code, 'register');
  await transporter.sendMail({ from:`"WiSpend" <${process.env.EMAIL_USER}>`, to:email, subject:'WiSpend — Verify your account', html:`<div style="font-family:Arial;max-width:480px;margin:0 auto;padding:24px;background:#f5f7fa;border-radius:12px"><h1 style="color:#16A882">Wi<span style="color:#F97316">Spend</span></h1><p>Hi ${name}! Your verification code is:</p><div style="text-align:center;font-size:36px;font-weight:700;letter-spacing:8px;color:#16A882;padding:16px;background:#e6f7f2;border-radius:12px">${code}</div><p style="color:#9ca3af;font-size:13px">Expires in 5 minutes.</p></div>` });
  return code;
}

async function sendPasswordResetOTP(email) {
  const code = generateOTP();
  storeOTP(email, code, 'reset');
  await transporter.sendMail({ from:`"WiSpend" <${process.env.EMAIL_USER}>`, to:email, subject:'WiSpend — Password Reset', html:`<div style="font-family:Arial;max-width:480px;margin:0 auto;padding:24px;background:#f5f7fa;border-radius:12px"><h1 style="color:#16A882">Wi<span style="color:#F97316">Spend</span></h1><p>Your password reset code:</p><div style="text-align:center;font-size:36px;font-weight:700;letter-spacing:8px;color:#F97316;padding:16px;background:#fff0e6;border-radius:12px">${code}</div><p style="color:#9ca3af;font-size:13px">Expires in 5 minutes.</p></div>` });
  return code;
}

module.exports = { generateOTP, storeOTP, verifyOTP, sendRegistrationOTP, sendPasswordResetOTP };

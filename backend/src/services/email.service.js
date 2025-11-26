// services/email.service.js

import { sendEmail } from '../utils/sendEmail.js';

export const sendOTPEmail = async (email, fullName, otp) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 40px auto; padding: 20px; border: 1px solid #ddd; border-radius: 12px; background: #f9f9f9;">
      <h2 style="color: #1a73e8; text-align: center;">Password Reset Request</h2>
      <p>Hi <strong>${fullName}</strong>,</p>
      <p>You requested to reset your password. Here is your OTP:</p>
      <div style="text-align: center; margin: 30px 0;">
        <h1 style="font-size: 36px; letter-spacing: 8px; color: #d32f2f; background: #fff; padding: 15px; border-radius: 10px; display: inline-block;">
          ${otp}
        </h1>
      </div>
      <p>This OTP is valid for <strong>10 minutes only</strong>.</p>
      <p style="color: #d32f2f;">If you didn't request this, someone may be trying to access your account.</p>
      <hr>
      <small>GATE Preparation Portal © 2025</small>
    </div>
  `;

  // YE CHANGE KAR DE → object bhej raha hai ab
  await sendEmail({
    email,
    subject: 'Your Password Reset OTP',
    message: `Your OTP is ${otp}. Valid for 10 minutes.`,
    html
  });
};

export const sendPasswordChangedEmail = async (email, fullName, ip, device) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 40px auto; padding: 20px; border: 2px solid #ff9800; border-radius: 12px; background: #fff8e1;">
      <h2 style="color: #ff6d00;">Security Alert: Password Changed</h2>
      <p>Hi <strong>${fullName}</strong>,</p>
      <p>Your password was <strong>successfully changed</strong>.</p>
      <ul>
        <li><strong>Time:</strong> ${new Date().toLocaleString('en-IN')}</li>
        <li><strong>IP Address:</strong> ${ip}</li>
        <li><strong>Device:</strong> ${device}</li>
      </ul>
      <p style="color: #d32f2f; font-weight: bold;">
        If this wasn't you, reset your password IMMEDIATELY and contact admin.
      </p>
      <hr>
      <small>GATE Portal Security Team</small>
    </div>
  `;

  // YE BHI CHANGE KAR DE
  await sendEmail({
    email,
    subject: 'Your Password Was Changed - Security Alert',
    message: `Your password was changed from IP: ${ip} using device: ${device}`,
    html
  });
};
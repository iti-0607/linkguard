const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

async function sendOtpEmail(to, subject, otp, purpose) {
  await transporter.sendMail({
    from: `"LinkGuard Security" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; background: #0f172a; color: #f8fafc; border-radius: 10px;">
        <h2 style="color: #3b82f6; margin-bottom: 8px;">LinkGuard</h2>
        <p>Your verification code to <strong>${purpose}</strong> is:</p>
        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; margin: 20px 0; color: #60a5fa;">
          ${otp}
        </div>
        <p style="font-size: 12px; color: #94a3b8;">This code expires in 10 minutes. If you didn't request this, ignore this email.</p>
      </div>
    `,
  });
}

module.exports = { sendOtpEmail };
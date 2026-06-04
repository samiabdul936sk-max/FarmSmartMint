async function sendMail(to, subject, html) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return; // Silently skip if no API key
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "FarmSmartMint <onboarding@resend.dev>", to, subject, html }),
    });
    if (res.ok) console.log(`[Email sent] → ${to}`);
  } catch (err) {
    // Ignore email errors — they're non-critical
  }
}

async function sendWelcomeEmail(name, email, phone) {
  const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:32px;background:#f9fafb;border-radius:12px;">
    <h1 style="color:#16a34a;text-align:center;">🌱 FarmSmartMint</h1>
    <p style="text-align:center;color:#6b7280;">Predict. Grow. Profit.</p>
    <div style="background:#fff;border-radius:10px;padding:24px;border:1px solid #e5e7eb;margin-top:16px;">
      <h2 style="color:#111827;">Welcome, ${name}! 🎉</h2>
      <p>Your FarmSmartMint account has been created.</p>
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px;margin:16px 0;">
        <p style="margin:0;color:#15803d;"><strong>Phone:</strong> ${phone}</p>
        <p style="margin:4px 0 0;color:#15803d;"><strong>Email:</strong> ${email}</p>
      </div>
    </div>
  </div>`;
  await sendMail(email, "Welcome to FarmSmartMint! 🌱", html);
}

async function sendLoginEmail(name, email, loginTime, ip) {
  const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:32px;background:#f9fafb;border-radius:12px;">
    <h1 style="color:#16a34a;text-align:center;">🌱 FarmSmartMint</h1>
    <div style="background:#fff;border-radius:10px;padding:24px;border:1px solid #e5e7eb;margin-top:16px;">
      <h2 style="color:#111827;">New Login Detected 🔐</h2>
      <p>Hi <strong>${name}</strong>, a new login was detected.</p>
      <div style="background:#fefce8;border:1px solid #fde68a;border-radius:8px;padding:16px;margin:16px 0;">
        <p style="margin:0;color:#92400e;"><strong>Time:</strong> ${loginTime}</p>
        <p style="margin:4px 0 0;color:#92400e;"><strong>IP:</strong> ${ip}</p>
      </div>
    </div>
  </div>`;
  await sendMail(email, "New Login to FarmSmartMint 🔐", html);
}

module.exports = { sendWelcomeEmail, sendLoginEmail };

"use strict";

const nodemailer = require("nodemailer");

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
}

function createTransporter() {
  const port = Number(process.env.SMTP_PORT) || 587;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

function buildTicketHtml(booking) {
  const amount = `₹${Number(booking.totalAmount || 0).toLocaleString("en-IN")}`;
  const studioWhatsapp = process.env.STUDIO_WHATSAPP || "919820041208";
  const waText = encodeURIComponent(
    `Namaste Prana & Clay! My booking ${booking.bookingId} for ${booking.sessionTitle} (${booking.dateLabel}) is confirmed.`
  );

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #fbf7f0; color: #2c1e18; padding: 24px;">
      <div style="max-width: 520px; margin: 0 auto; background: #fffdf9; border: 1px solid #e4d6c4; border-radius: 18px; overflow: hidden;">
        <div style="background: #f5ecde; padding: 20px 24px; border-bottom: 1px dashed #d3bfa8;">
          <p style="margin: 0 0 4px; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #b86446; font-weight: 700;">
            Prana &amp; Clay &middot; Booking Confirmed
          </p>
          <h1 style="margin: 0; font-family: Georgia, serif; font-size: 26px; font-weight: 600; color: #2c1e18;">
            ${escapeHtml(booking.sessionTitle)}
          </h1>
        </div>
        <div style="padding: 20px 24px; font-size: 14px; line-height: 1.6;">
          <p style="margin: 0 0 14px;">Namaste ${escapeHtml(booking.name)}, your mat reservation is confirmed and paid.</p>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
            <tr><td style="padding: 6px 0; color: #6e5a4f;">Booking ID</td><td style="padding: 6px 0; font-weight: 700; text-align: right;">${escapeHtml(booking.bookingId)}</td></tr>
            <tr><td style="padding: 6px 0; color: #6e5a4f;">Date &amp; Time</td><td style="padding: 6px 0; font-weight: 600; text-align: right;">${escapeHtml(booking.dateLabel)}, ${escapeHtml(booking.timeLabel)}</td></tr>
            <tr><td style="padding: 6px 0; color: #6e5a4f;">Studio Room</td><td style="padding: 6px 0; font-weight: 600; text-align: right;">${escapeHtml(booking.room)}</td></tr>
            <tr><td style="padding: 6px 0; color: #6e5a4f;">Teacher</td><td style="padding: 6px 0; font-weight: 600; text-align: right;">${escapeHtml(booking.teacher)}</td></tr>
            <tr><td style="padding: 6px 0; color: #6e5a4f;">Mats Reserved</td><td style="padding: 6px 0; font-weight: 600; text-align: right;">${escapeHtml(booking.mats)}</td></tr>
            <tr><td style="padding: 6px 0; color: #6e5a4f;">Amount Paid</td><td style="padding: 6px 0; font-weight: 700; color: #9a4f35; text-align: right;">${amount}</td></tr>
            <tr><td style="padding: 6px 0; color: #6e5a4f;">Payment Method</td><td style="padding: 6px 0; font-weight: 600; text-align: right;">${escapeHtml(booking.upiMethod)}</td></tr>
            ${booking.utr ? `<tr><td style="padding: 6px 0; color: #6e5a4f;">UTR Reference</td><td style="padding: 6px 0; font-family: monospace; text-align: right;">${escapeHtml(booking.utr)}</td></tr>` : ""}
          </table>
          <p style="margin: 0 0 18px; font-size: 13px; color: #6e5a4f;">
            Please arrive 10 minutes early. All cork mats and props are provided at 12th Main, Indiranagar, Bengaluru.
          </p>
          <a href="https://wa.me/${escapeHtml(studioWhatsapp)}?text=${waText}"
             style="display: inline-block; padding: 11px 18px; background: #b86446; color: #fffaf4; text-decoration: none; border-radius: 999px; font-weight: 600; font-size: 13px;">
            Message Studio on WhatsApp
          </a>
        </div>
      </div>
    </div>
  `;
}

function buildTicketText(booking) {
  const amount = `₹${Number(booking.totalAmount || 0).toLocaleString("en-IN")}`;
  return [
    `Namaste ${booking.name},`,
    ``,
    `Your Prana & Clay booking is confirmed!`,
    `Booking ID: ${booking.bookingId}`,
    `Session: ${booking.sessionTitle}`,
    `When: ${booking.dateLabel}, ${booking.timeLabel}`,
    `Room: ${booking.room}`,
    `Teacher: ${booking.teacher}`,
    `Mats: ${booking.mats}`,
    `Total Paid: ${amount}`,
    `Payment: ${booking.upiMethod}${booking.utr ? ` (Ref: ${booking.utr})` : ""}`,
    ``,
    `Location: 12th Main, Indiranagar, Bengaluru`,
    `Please arrive 10 minutes early. Warmly, Prana & Clay`
  ].join("\n");
}

/**
 * Outbound-only transactional ticket confirmation email.
 * Never reads or accesses any user email inbox.
 */
async function sendBookingConfirmationEmail(booking) {
  if (!booking || !booking.email) {
    return { sent: false, skipped: true, reason: "no_email_provided" };
  }

  const subject = `Prana & Clay Pass Confirmed — ${booking.bookingId} (${booking.sessionTitle})`;
  const text = buildTicketText(booking);
  const html = buildTicketHtml(booking);

  if (!isSmtpConfigured()) {
    console.log(`[mailer] SMTP not configured. Previewing email to ${booking.email}: ${subject}`);
    return { sent: false, preview: true, reason: "smtp_not_configured" };
  }

  try {
    const transporter = createTransporter();
    const from = process.env.SMTP_FROM || `"Prana & Clay" <${process.env.SMTP_USER}>`;
    const info = await transporter.sendMail({
      from,
      to: booking.email,
      subject,
      text,
      html
    });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    console.error("[mailer] Failed to send confirmation email:", err.message);
    return { sent: false, error: err.message };
  }
}

module.exports = {
  isSmtpConfigured,
  sendBookingConfirmationEmail
};

const nodemailer = require('nodemailer');
const QRCode = require('qrcode');
const config = require('../config/env');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  if (!config.email || !config.email.host) {
    console.log('[EmailService] Email not configured - using console fallback');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port || 587,
    secure: config.email.secure || false,
    auth: {
      user: config.email.user,
      pass: config.email.pass,
    },
  });

  return transporter;
};

const sendEmail = async ({ to, subject, html, text }) => {
  const transport = getTransporter();

  if (!transport) {
    console.log(`[EmailService - DEV] To: ${to}\nSubject: ${subject}\nBody: ${text || html}`);
    return { success: true, dev: true };
  }

  const info = await transport.sendMail({
    from: config.email.from || `"Sales Portal" <${config.email.user}>`,
    to,
    subject,
    text: text || html.replace(/<[^>]+>/g, ''),
    html,
  });

  return { success: true, messageId: info.messageId };
};

const sendRegistrationConfirmation = async (to, { name, password }) => {
  const subject = 'Registration Successful - Welcome to Sales Portal!';

  // Generate QR code with login credentials as data URI
  const qrData = JSON.stringify({ name, email: to, password });
  const qrDataUri = await QRCode.toDataURL(qrData, { width: 200, margin: 2 });

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #333;">Welcome, ${name}!</h2>
      <p>Your account has been created successfully.</p>
      <div style="background: #f0f9ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
        <p style="margin: 4px 0;"><strong>Name:</strong> ${name}</p>
        <p style="margin: 4px 0;"><strong>Email:</strong> ${to}</p>
        <p style="margin: 4px 0;"><strong>Password:</strong> ${password}</p>
      </div>
      <div style="text-align: center; margin: 25px 0;">
        <p style="font-size: 14px; color: #555; margin-bottom: 10px;"><strong>Scan QR to save your credentials</strong></p>
        <img src="${qrDataUri}" alt="Login Credentials QR Code" style="border: 1px solid #e0e0e0; border-radius: 8px; padding: 8px; background: #fff;" />
      </div>
      <p style="color: #666; font-size: 14px;">You can now log in using the above credentials.</p>
      <p style="color: #666; font-size: 14px;">If you didn't create this account, please ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
      <p style="color: #999; font-size: 12px;">Sales Portal</p>
    </div>
  `;

  return sendEmail({ to, subject, html });
};

const sendOrderConfirmationEmail = async (to, order) => {
  const subject = `Order Confirmation - ${order.orderNumber}`;
  const itemsHtml = order.items.map(item => `
    <tr>
      <td style="padding: 8px; border-bottom: 1px solid #eee;">${item.name}</td>
      <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
      <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">₹${item.price.toFixed(2)}</td>
      <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">₹${item.total.toFixed(2)}</td>
    </tr>
  `).join('');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #333;">Order Confirmed!</h2>
      <p>Thank you for your order <strong>${order.orderNumber}</strong></p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <thead>
          <tr style="background: #f4f4f4;">
            <th style="padding: 8px; text-align: left;">Product</th>
            <th style="padding: 8px; text-align: center;">Qty</th>
            <th style="padding: 8px; text-align: right;">Price</th>
            <th style="padding: 8px; text-align: right;">Total</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
      </table>
      <div style="text-align: right; font-size: 18px; font-weight: bold; margin-top: 10px;">
        Grand Total: ₹${order.total.toFixed(2)}
      </div>
      <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
      <p style="color: #999; font-size: 12px;">Sales Portal</p>
    </div>
  `;

  return sendEmail({ to, subject, html });
};

const sendOrderStatusUpdateEmail = async (to, order, newStatus) => {
  const subject = `Order Update - ${order.orderNumber}`;
  const statusMessages = {
    confirmed: 'Your order has been confirmed.',
    processing: 'Your order is being processed.',
    shipped: `Your order has been shipped. Tracking: ${order.trackingNumber || 'N/A'}`,
    out_for_delivery: 'Your order is out for delivery.',
    delivered: 'Your order has been delivered.',
    cancelled: 'Your order has been cancelled.',
    completed: 'Your order has been completed.',
  };

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #333;">Order Status Update</h2>
      <p>Order <strong>${order.orderNumber}</strong></p>
      <div style="background: #f0f9ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
        <strong>Status:</strong> <span style="text-transform: capitalize;">${newStatus.replace(/_/g, ' ')}</span>
      </div>
      <p>${statusMessages[newStatus] || 'Your order status has been updated.'}</p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
      <p style="color: #999; font-size: 12px;">Sales Portal</p>
    </div>
  `;

  return sendEmail({ to, subject, html });
};

module.exports = {
  sendEmail,
  sendRegistrationConfirmation,
  sendOrderConfirmationEmail,
  sendOrderStatusUpdateEmail,
};

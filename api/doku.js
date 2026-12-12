import crypto from 'crypto';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { invoice_number, amount, customer_name, customer_email } = req.body;

  // ==========================================
  // KONFIGURASI DOKU PRODUCTION
  // ==========================================
  const CLIENT_ID = "BRN-0215-1796946090001";
  const SECRET_KEY = "doku_key_c5a782cf1b854a86891d29a3df5bf1cb"; 
  const DOKU_URL = "https://api.doku.com/checkout/v1/payment"; // Production
  const targetPath = "/checkout/v1/payment";
  // ==========================================

  try {
    const requestId = crypto.randomUUID();
    // Format timestamp: 2026-12-12T09:28:00Z (ISO 8601)
    const requestTimestamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

    const payload = {
      order: {
        invoice_number: invoice_number,
        amount: parseInt(amount),
        currency: "IDR",
        callback_url: "https://panel-zero-baf2.vercel.app/api/webhook-doku" // Ganti link Vercel Redz
      },
      payment: {
        payment_due_date: 60,
      },
      customer: {
        name: customer_name,
        email: customer_email
      }
    };

    const bodyString = JSON.stringify(payload);
    const digest = crypto.createHash('sha256').update(bodyString).digest('base64');

    // Signature String harus persis format ini
    const signatureString = `Client-Id:${CLIENT_ID}\nRequest-Id:${requestId}\nRequest-Timestamp:${requestTimestamp}\nRequest-Target:${targetPath}\nDigest:${digest}`;
    const signature = crypto.createHmac('sha256', SECRET_KEY).update(signatureString).digest('base64');

    const response = await fetch(DOKU_URL, {
      method: 'POST',
      headers: {
        'Client-Id': CLIENT_ID,
        'Request-Id': requestId,
        'Request-Timestamp': requestTimestamp,
        'Request-Target': targetPath,
        'Digest': digest,
        'Signature': `HMACSHA256=${signature}`,
        'Content-Type': 'application/json'
      },
      body: bodyString
    });

    const data = await response.json();
    
    if (response.ok) {
      res.status(200).json(data);
    } else {
      res.status(response.status).json({ error: data.error || data.message || "Gagal membuat transaksi DOKU" });
    }

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

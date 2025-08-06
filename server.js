const express = require('express');
const axios = require('axios');
const crypto = require('crypto');
const app = express();

app.use(express.json());

const accessToken = process.env.FACEBOOK_ACCESS_TOKEN;
const pixelId = process.env.PIXEL_ID;

function hash(value) {
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}

app.post('/capi', async (req, res) => {
  try {
    const { email, phone, amount } = req.body;

    if (!email || !phone || !amount) {
      return res.status(400).json({ error: 'Missing required fields: email, phone, amount' });
    }

    const event = {
      event_name: 'Purchase',
      event_time: Math.floor(Date.now() / 1000),
      action_source: 'website',
      event_source_url: 'https://pages.razorpay.com/',
      user_data: {
        em: [hash(email)],
        ph: [hash(phone)],
      },
      custom_data: {
        currency: 'INR',
        value: parseFloat(amount),
      }
    };

    const fbRes = await axios.post(
      `https://graph.facebook.com/v18.0/${pixelId}/events?access_token=${accessToken}`,
      { data: [event] }
    );

    res.json({ status: 'success', fb: fbRes.data });
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to send event to Facebook' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`CAPI Forwarder running on port ${PORT}`));

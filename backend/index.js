require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.use(cors());

// Step 1: Redirect to Google
app.get('/auth/google', (req, res) => {
  const url = `https://accounts.google.com/o/oauth2/v2/auth?` +
    `client_id=${process.env.CLIENT_ID}` +
    `&redirect_uri=${process.env.REDIRECT_URI}` +
    `&response_type=code` +
    `&scope=openid profile email`;

  res.redirect(url);
});

// Step 2: Callback
app.get('/callback', async (req, res) => {
  const code = req.query.code;

  try {
    const tokenRes = await axios.post(
      'https://oauth2.googleapis.com/token',
      {
        code,
        client_id: process.env.CLIENT_ID,
        client_secret: process.env.CLIENT_SECRET,
        redirect_uri: process.env.REDIRECT_URI,
        grant_type: 'authorization_code'
      }
    );

    const access_token = tokenRes.data.access_token;

    const userRes = await axios.get(
      'https://www.googleapis.com/oauth2/v2/userinfo',
      {
        headers: {
          Authorization: `Bearer ${access_token}`
        }
      }
    );

    // Send user data to frontend
    res.redirect(`${process.env.FRONTEND_URL}?user=${encodeURIComponent(JSON.stringify(userRes.data))}`);

  } catch (err) {
    res.send('Login failed');
  }
});

app.listen(3000, () => console.log('Backend running on http://localhost:3000'));
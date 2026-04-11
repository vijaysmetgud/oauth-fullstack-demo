require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const jwt = require('jsonwebtoken');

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

  if (!code) {
    return res.send("❌ Missing code");
  }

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

    const user = userRes.data;

    const token = jwt.sign(
      {
        email: user.email,
        name: user.name
      },
      "mysecretkey",
      { expiresIn: "1h" }
    );

    res.redirect(`http://3.236.101.104?token=${token}`);

  } catch (err) {
    console.error(err.response?.data || err.message);
    res.send('Login failed');
  }
});

// Protected route
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, "mysecretkey", (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
}

app.get('/profile', verifyToken, (req, res) => {
  res.json({
    message: "Protected data",
    user: req.user
  });
});

app.listen(3000, () => {
  console.log("🚀 Backend running on http://localhost:3000");
});

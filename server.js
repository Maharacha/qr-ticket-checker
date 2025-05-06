const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;
const BASE = '/qr';

// Serve static files
app.use(BASE, express.static(path.join(__dirname, 'build')));

// Fallback to index.html for SPA routing
app.get(new RegExp(`^${BASE}(/.*)?$`), (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`App listening on http://localhost:${PORT}${BASE}`);
});

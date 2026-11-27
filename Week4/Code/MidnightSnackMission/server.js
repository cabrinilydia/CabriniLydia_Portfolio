/* DM3014 Interactive Devices, Ashley Hi 2026
 * Week 4 - Play Environments
 * Project: Midnight Snack Mission (server.js, the relay)
 * By: Cabrini Lydia Lourdu Leo
 *
 * An HTTPS + Socket.IO server that serves public/ and passes every
 * "control" message from the phone straight on to the laptop.
 *
 * This file is the lecturer's 2_handoff server. What I added:
 *  - a "phone-disconnected" message, so the laptop can stop the player
 *    if the phone drops mid-walk
 *  - startup messages that print the laptop link and the phone link
 *    (with this laptop's Wi-Fi IP filled in)
 */

const express = require('express');
const app = express();
const fs = require('fs');
const path = require('path');
const os = require('os');

const KEY_PATH = path.join(__dirname, 'key.pem');
const CERT_PATH = path.join(__dirname, 'cert.pem');

if (!fs.existsSync(KEY_PATH) || !fs.existsSync(CERT_PATH)) {
  console.error('');
  console.error('Missing key.pem / cert.pem.');
  console.error('Generate a self-signed certificate first:');
  console.error('');
  console.error('  openssl req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -days 365 -nodes -subj "/CN=localhost"');
  console.error('');
  process.exit(1);
}

const server = require('https').createServer(
  {
    key: fs.readFileSync(KEY_PATH),
    cert: fs.readFileSync(CERT_PATH),
  },
  app
);
const io = require('socket.io')(server);

// disable caching on everything served from /public
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.use(express.static('public'));

io.on('connection', (socket) => {
  console.log('device connected:', socket.id);

  // relay any "control" message straight to everyone else in the room
  socket.on('control', (data) => {
    socket.broadcast.emit('control', data);
  });

  socket.on('disconnect', () => {
    console.log('device disconnected:', socket.id);
    // tell the laptop a device dropped so it can stop any held direction
    socket.broadcast.emit('phone-disconnected');
  });
});

const PORT = 3000;

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

server.listen(PORT, () => {
  const ip = getLocalIP();
  console.log('');
  console.log('Midnight Snack Mission server running (HTTPS)');
  console.log('-------------------------------------------------');
  console.log('Laptop (play environment):');
  console.log(`  https://localhost:${PORT}/laptop.html`);
  console.log('');
  console.log('Phone (remote) — on the same Wi-Fi as this laptop:');
  console.log(`  https://${ip}:${PORT}/phone.html`);
  console.log('');
  console.log('The phone will show a certificate warning on first visit');
  console.log('(self-signed cert) — tap "Show Details" then "visit this');
  console.log('website" to proceed. This only needs to happen once.');
  console.log('-------------------------------------------------');
  console.log('');
});

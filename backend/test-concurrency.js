/**
 * Concurrency Test Script
 * Verifies that two simultaneous booking requests for the exact same slot
 * results in exactly ONE 201 Created and ONE 409 Conflict.
 * 
 * Usage: node test-concurrency.js <spaceId> <memberAccessToken1> <memberAccessToken2>
 */

const http = require('http');

const API_HOST = 'localhost';
const API_PORT = 5000;

const spaceId = process.argv[2];
const token1 = process.argv[3];
const token2 = process.argv[4];

if (!spaceId || !token1 || !token2) {
  console.log('Usage: node test-concurrency.js <spaceId> <token1> <token2>');
  process.exit(1);
}

const bookingData = {
  spaceId,
  date: new Date().toISOString().split('T')[0],
  startTime: '18:00',
  endTime: '19:00',
};

const sendBookingRequest = (token, label) => {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(bookingData);

    const options = {
      hostname: API_HOST,
      port: API_PORT,
      path: '/bookings',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        'Authorization': `Bearer ${token}`,
      },
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        resolve({
          label,
          statusCode: res.statusCode,
          body: JSON.parse(body || '{}'),
        });
      });
    });

    req.on('error', (e) => reject(e));
    req.write(postData);
    req.end();
  });
};

console.log('--- Launching simultaneous booking requests ---');

Promise.all([
  sendBookingRequest(token1, 'Request A'),
  sendBookingRequest(token2, 'Request B'),
])
  .then((results) => {
    console.log('\n--- Results ---');
    results.forEach((r) => {
      console.log(`[${r.label}] Status: ${r.statusCode}`);
      console.log(`Payload:`, r.body);
    });

    const statusCodes = results.map((r) => r.statusCode);
    const has201 = statusCodes.includes(201);
    const has409 = statusCodes.includes(409);

    if (has201 && has409 && statusCodes.length === 2) {
      console.log('\n✅ TEST PASSED: Exactly one request succeeded (201) and one failed with conflict (409).');
    } else {
      console.log('\n❌ TEST FAILED: Concurrency rule violated!');
    }
  })
  .catch((err) => {
    console.error('Error during test:', err);
  });

const http = require('http');
const { execSync } = require('child_process');

const API_HOST = 'localhost';
const API_PORT = 5000;

function apiRequest(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : '';
    const headers = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData),
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(
      { hostname: API_HOST, port: API_PORT, path, method, headers },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(data || '{}') });
          } catch {
            resolve({ status: res.statusCode, data });
          }
        });
      }
    );
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function main() {
  const ts = Date.now().toString().slice(-4);
  const u1Email = `member1_${ts}@test.com`;
  const u2Email = `member2_${ts}@test.com`;
  const pass = 'Password123!';

  console.log('1. Registering user 1 & user 2 via API...');
  await apiRequest('POST', '/auth/register', { name: 'Member One', email: u1Email, password: pass, role: 'member' });
  await new Promise((r) => setTimeout(r, 500));
  await apiRequest('POST', '/auth/register', { name: 'Member Two', email: u2Email, password: pass, role: 'member' });

  console.log('2. Logging in via API to acquire access tokens...');
  await new Promise((r) => setTimeout(r, 500));
  const res1 = await apiRequest('POST', '/auth/login', { email: u1Email, password: pass });
  const token1 = res1.data?.accessToken;

  await new Promise((r) => setTimeout(r, 500));
  const res2 = await apiRequest('POST', '/auth/login', { email: u2Email, password: pass });
  const token2 = res2.data?.accessToken;

  if (!token1 || !token2) {
    console.error('Failed to get tokens from API:', { res1: res1.data, res2: res2.data });
    process.exit(1);
  }
  console.log('Tokens 1: ', token1);
  console.log('Tokens 2: ', token2);
  console.log('✅ Tokens acquired from API successfully.');

  console.log('3. Getting space ID...');
  const spacesRes = await apiRequest('GET', '/spaces');
  let spaceId = spacesRes.data?.spaces?.[0]?._id;

  if (!spaceId) {
    // Register admin to create a space
    const adminEmail = `admin_${ts}@test.com`;
    await apiRequest('POST', '/auth/register', { name: 'Admin User', email: adminEmail, password: pass, role: 'admin' });
    const adminLogin = await apiRequest('POST', '/auth/login', { email: adminEmail, password: pass });
    const adminToken = adminLogin.data?.accessToken;

    const createSpace = await apiRequest(
      'POST',
      '/spaces',
      { name: `Test Desk ${ts}`, type: 'desk', capacity: 2, pricingPerHour: 15, description: 'Test desk' },
      adminToken
    );
    spaceId = createSpace.data?._id;
  }

  if (!spaceId) {
    console.error('Failed to find or create a space ID.');
    process.exit(1);
  }

  console.log(`✅ Space ID: ${spaceId}`);
  console.log(`\n4. Running: node test-concurrency.js ${spaceId} <token1> <token2>\n`);

  try {
    const output = execSync(`node test-concurrency.js ${spaceId} "${token1}" "${token2}"`, {
      encoding: 'utf-8',
      cwd: __dirname,
    });
    console.log(output);
  } catch (err) {
    console.log(err.stdout || err.message);
  }
}

main();

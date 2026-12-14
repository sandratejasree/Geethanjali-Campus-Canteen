// Node.js Fundamentals: HTTP server, modules, File System and JSON
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const publicFolder = path.join(__dirname, 'public');
const ordersFile = path.join(__dirname, 'orders.json');

const menu = [
  { id: 'biryani', name: 'Veg biryani', price: 120 },
  { id: 'dosa', name: 'Masala dosa', price: 60 },
  { id: 'tea', name: 'Tea', price: 15 }
];

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); }
      catch (error) { reject(error); }
    });
    req.on('error', reject);
  });
}

function readOrders() {
  try {
    if (!fs.existsSync(ordersFile)) fs.writeFileSync(ordersFile, '[]');
    return JSON.parse(fs.readFileSync(ordersFile, 'utf8'));
  } catch (error) {
    return [];
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    const html = fs.readFileSync(path.join(publicFolder, 'index.html'));
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(html);
  }

  if (req.method === 'GET' && req.url === '/style.css') {
    const css = fs.readFileSync(path.join(publicFolder, 'style.css'));
    res.writeHead(200, { 'Content-Type': 'text/css' });
    return res.end(css);
  }

  if (req.method === 'GET' && req.url === '/api/menu') {
    return sendJson(res, 200, menu);
  }

  if (req.method === 'GET' && req.url === '/api/orders') {
    return sendJson(res, 200, readOrders());
  }

  if (req.method === 'POST' && req.url === '/api/bill') {
    try {
      const data = await readRequestBody(req);
      const studentName = String(data.studentName || '').trim();
      if (!studentName) return sendJson(res, 400, { message: 'Please enter student name.' });

      const items = menu.map(item => {
        const quantity = Number(data.quantities?.[item.id] || 0);
        return { ...item, quantity, amount: item.price * quantity };
      });

      if (items.some(item => !Number.isInteger(item.quantity) || item.quantity < 0 || item.quantity > 99)) {
        return sendJson(res, 400, { message: 'Quantity must be a whole number from 0 to 99.' });
      }
      if (!items.some(item => item.quantity > 0)) {
        return sendJson(res, 400, { message: 'Please select at least one item.' });
      }

      const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
      const gst = Number((subtotal * 0.05).toFixed(2));
      const order = {
        orderId: `ORD-${String(Date.now()).slice(-6)}`,
        studentName,
        items: items.filter(item => item.quantity > 0),
        subtotal,
        gst,
        total: Number((subtotal + gst).toFixed(2)),
        createdAt: new Date().toISOString()
      };

      const orders = readOrders();
      orders.push(order);
      fs.writeFileSync(ordersFile, JSON.stringify(orders, null, 2));
      return sendJson(res, 201, { message: 'Order saved', order });
    } catch (error) {
      return sendJson(res, 400, { message: 'Invalid request data.' });
    }
  }

  return sendJson(res, 404, { message: 'Route not found' });
});

server.listen(PORT, () => console.log(`Canteen Billing running at http://localhost:${PORT}`));

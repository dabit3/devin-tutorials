import http from 'node:http';
import { overall } from './status.js';

const services = [{ name: 'API', up: true }, { name: 'Checkout', up: true }];
http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ status: overall(services), services }));
}).listen(process.env.PORT || 3000);

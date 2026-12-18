import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { computeJuicio } from './compute.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { CODE_SECRET, ADMIN_KEY, PORT = 3000, DATA_DIR = path.join(root, 'data') } = process.env;
if (!CODE_SECRET || CODE_SECRET.length < 16) { console.error('Falta CODE_SECRET (mínimo 16 caracteres).'); process.exit(1); }
if (!ADMIN_KEY || ADMIN_KEY.length < 12) { console.error('Falta ADMIN_KEY (mínimo 12 caracteres).'); process.exit(1); }
http.createServer(createApp({ secret: CODE_SECRET, adminKey: ADMIN_KEY, dataDir: DATA_DIR, publicDir: path.join(root, 'public'), compute: computeJuicio }))
  .listen(PORT, () => console.log('Horaria escuchando en el puerto ' + PORT));

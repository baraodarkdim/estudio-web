require('dotenv').config();
const express = require('express');
const session = require('express-session');
const multer  = require('multer');
const fs      = require('fs');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;
const PASS = process.env.ADMIN_PASSWORD || 'estudio2025';
const DATA_FILE = path.join(__dirname, 'data', 'content.json');

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'estudio-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// ─── Multer ───────────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: path.join(__dirname, 'public', 'uploads'),
  filename: (_, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    const name = Date.now() + '-' + Math.round(Math.random() * 1e9) + ext;
    cb(null, name);
  }
});
const upload = multer({ storage, limits: { fileSize: 500 * 1024 * 1024 } });

// ─── Helpers ──────────────────────────────────────────────────────────────────
const readContent  = () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const writeContent = (data) => fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
const requireAuth  = (req, res, next) =>
  req.session.authenticated ? next() : res.status(401).json({ error: 'Não autorizado' });

function fileType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (['.jpg','.jpeg','.png','.gif','.webp','.avif'].includes(ext)) return 'image';
  if (['.mp4','.webm','.mov','.avi','.mkv'].includes(ext))          return 'video';
  return 'other';
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
app.post('/api/login', (req, res) => {
  if (req.body.password === PASS) {
    req.session.authenticated = true;
    res.json({ success: true });
  } else {
    res.status(401).json({ error: 'Senha incorreta' });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ success: true }));
});

app.get('/api/auth', (req, res) => {
  res.json({ authenticated: !!req.session.authenticated });
});

// ─── Content ──────────────────────────────────────────────────────────────────
app.get('/api/content', (_req, res) => {
  try { res.json(readContent()); }
  catch { res.status(500).json({ error: 'Erro ao ler conteúdo' }); }
});

app.post('/api/content', requireAuth, (req, res) => {
  try {
    const current = readContent();
    const section = req.body.section;
    if (section) {
      current[section] = req.body.data;
    } else {
      Object.assign(current, req.body);
    }
    writeContent(current);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao salvar: ' + e.message });
  }
});

// ─── Upload ───────────────────────────────────────────────────────────────────
app.post('/api/upload', requireAuth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo enviado' });
  res.json({
    success: true,
    url:      '/uploads/' + req.file.filename,
    filename: req.file.filename,
    type:     fileType(req.file.filename)
  });
});

app.get('/api/uploads', requireAuth, (_req, res) => {
  const dir = path.join(__dirname, 'public', 'uploads');
  try {
    const files = fs.readdirSync(dir)
      .filter(f => f !== '.gitkeep')
      .map(f => ({ filename: f, url: '/uploads/' + f, type: fileType(f) }))
      .reverse();
    res.json(files);
  } catch { res.json([]); }
});

app.delete('/api/uploads/:filename', requireAuth, (req, res) => {
  const file = path.join(__dirname, 'public', 'uploads', req.params.filename);
  try { fs.unlinkSync(file); res.json({ success: true }); }
  catch { res.status(404).json({ error: 'Arquivo não encontrado' }); }
});

// ─── Admin route ──────────────────────────────────────────────────────────────
app.get('/admin', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin', 'index.html'));
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🎬  E Studio — http://localhost:${PORT}`);
  console.log(`🔐  Admin     — http://localhost:${PORT}/admin`);
  console.log(`🔑  Senha     — ${PASS}\n`);
});

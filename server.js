require('dotenv').config();

const express = require('express');
const path = require('path');
const fs = require('fs');
const helmet = require('helmet');
const cors = require('cors');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = process.env.DB_FILE || path.join(__dirname, 'data', 'gamer.db');

// garante pasta do DB
fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });

// conecta e cria tabela (migra se faltar colunas)
const db = new Database(DB_FILE);
db.pragma('journal_mode = wal');

db.prepare(`
  CREATE TABLE IF NOT EXISTS missions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game TEXT NOT NULL,
    mission TEXT NOT NULL,
    platform TEXT,
    status TEXT NOT NULL DEFAULT 'backlog',
    priority INTEGER NOT NULL DEFAULT 3,
    done INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`).run();

// Migração leve: se o banco antigo não tinha colunas, adiciona
const cols = db.prepare(`PRAGMA table_info(missions)`).all().map(c => c.name);
if (!cols.includes('status')) db.prepare(`ALTER TABLE missions ADD COLUMN status TEXT NOT NULL DEFAULT 'backlog'`).run();
if (!cols.includes('priority')) db.prepare(`ALTER TABLE missions ADD COLUMN priority INTEGER NOT NULL DEFAULT 3`).run();

// normaliza: done true => status 'done'
db.prepare(`UPDATE missions SET status='done' WHERE done=1 AND status!='done'`).run();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const VALID_STATUS = new Set(['backlog','playing','done']);
const clampPriority = p => Math.min(5, Math.max(1, Number.isFinite(+p) ? +p : 3));

// ---------- Rotas ----------

// Listar com filtros ?q=&status=&platform=
app.get('/api/missions', (req, res) => {
  const q = (req.query.q || '').trim();
  const status = (req.query.status || '').trim();
  const platform = (req.query.platform || '').trim();

  const where = [];
  const args = [];

  if (q) {
    where.push('(game LIKE ? OR mission LIKE ?)');
    args.push(`%${q}%`, `%${q}%`);
  }
  if (status && VALID_STATUS.has(status)) {
    where.push('status = ?');
    args.push(status);
  }
  if (platform) {
    where.push('platform LIKE ?');
    args.push(`%${platform}%`);
  }

  const sql = `
    SELECT * FROM missions
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY priority DESC, id DESC
  `;
  const rows = db.prepare(sql).all(...args);
  res.json(rows.map(r => ({ ...r, done: r.status === 'done' || r.done === 1 })));
});

// Criar
app.post('/api/missions', (req, res) => {
  let { game, mission, platform, status = 'backlog', priority = 3 } = req.body || {};
  if (!game || !game.trim()) return res.status(400).json({ error: 'game é obrigatório' });
  if (!mission || !mission.trim()) return res.status(400).json({ error: 'mission é obrigatória' });
  status = VALID_STATUS.has(status) ? status : 'backlog';
  priority = clampPriority(priority);

  const info = db.prepare(
    `INSERT INTO missions (game, mission, platform, status, priority)
     VALUES (?, ?, ?, ?, ?)`
  ).run(game.trim(), mission.trim(), (platform || '').trim(), status, priority);

  const row = db.prepare(`SELECT * FROM missions WHERE id = ?`).get(info.lastInsertRowid);
  row.done = row.status === 'done' || row.done === 1;
  res.status(201).json(row);
});

// Atualizar
app.patch('/api/missions/:id', (req, res) => {
  const { id } = req.params;
  const { game, mission, platform, status, priority, done } = req.body || {};

  const exists = db.prepare(`SELECT * FROM missions WHERE id = ?`).get(id);
  if (!exists) return res.status(404).json({ error: 'missão não encontrada' });

  if (typeof game === 'string') db.prepare(`UPDATE missions SET game=? WHERE id=?`).run(game, id);
  if (typeof mission === 'string') db.prepare(`UPDATE missions SET mission=? WHERE id=?`).run(mission, id);
  if (typeof platform === 'string') db.prepare(`UPDATE missions SET platform=? WHERE id=?`).run(platform, id);
  if (typeof status === 'string' && VALID_STATUS.has(status)) {
    db.prepare(`UPDATE missions SET status=? WHERE id=?`).run(status, id);
  }
  if (typeof priority !== 'undefined') {
    db.prepare(`UPDATE missions SET priority=? WHERE id=?`).run(clampPriority(priority), id);
  }
  // compat: se veio "done", converte para status
  if (typeof done === 'boolean') {
    db.prepare(`UPDATE missions SET status=? WHERE id=?`).run(done ? 'done' : 'backlog', id);
  }

  const row = db.prepare(`SELECT * FROM missions WHERE id=?`).get(id);
  row.done = row.status === 'done' || row.done === 1;
  res.json(row);
});

// Remover
app.delete('/api/missions/:id', (req, res) => {
  const info = db.prepare(`DELETE FROM missions WHERE id=?`).run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'missão não encontrada' });
  res.status(204).end();
});

// Resumo por plataforma e status
app.get('/api/summary', (_req, res) => {
  const perPlatform = db.prepare(`
    SELECT COALESCE(NULLIF(TRIM(platform),''),'(Sem plataforma)') as platform,
           COUNT(*) as total,
           SUM(CASE WHEN status='backlog' THEN 1 ELSE 0 END) as backlog,
           SUM(CASE WHEN status='playing' THEN 1 ELSE 0 END) as playing,
           SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) as done
    FROM missions
    GROUP BY platform
    ORDER BY total DESC
  `).all();

  const totals = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status='backlog' THEN 1 ELSE 0 END) as backlog,
      SUM(CASE WHEN status='playing' THEN 1 ELSE 0 END) as playing,
      SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) as done
    FROM missions
  `).get();

  res.json({ totals, perPlatform });
});

app.listen(PORT, () => {
  console.log(`🎮 API Gamer rodando em http://localhost:${PORT}`);
});

import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'lottery.db');

// Initialize Database
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// Create table if not exists
db.exec(`
  CREATE TABLE IF NOT EXISTS draws (
    id INTEGER PRIMARY KEY,
    date TEXT NOT NULL,
    numbers TEXT NOT NULL
  )
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  
  // Get all draws
  app.get('/api/draws', (req, res) => {
    try {
      const rows = db.prepare('SELECT * FROM draws ORDER BY id ASC').all();
      const draws = rows.map((row: any) => ({
        id: row.id,
        date: row.date,
        numbers: JSON.parse(row.numbers)
      }));
      res.json(draws);
    } catch (error) {
      console.error('Error fetching draws:', error);
      res.status(500).json({ error: 'Failed to fetch draws' });
    }
  });

  // Add new draws (bulk or single)
  app.post('/api/draws', (req, res) => {
    try {
      const newDraws = req.body; // Expecting array of { id, date, numbers }
      
      if (!Array.isArray(newDraws)) {
        return res.status(400).json({ error: 'Input must be an array of draws' });
      }

      const insert = db.prepare('INSERT INTO draws (id, date, numbers) VALUES (@id, @date, @numbers)');
      const check = db.prepare('SELECT 1 FROM draws WHERE id = ?');

      const insertTransaction = db.transaction((draws) => {
        let addedCount = 0;
        let lastAddedId = null;
        
        for (const draw of draws) {
          // Check if exists (Explicit check as requested)
          const exists = check.get(draw.id);
          
          if (!exists) {
            insert.run({
              id: draw.id,
              date: draw.date,
              numbers: JSON.stringify(draw.numbers)
            });
            addedCount++;
            lastAddedId = draw.id;
          }
        }
        return { addedCount, lastAddedId };
      });

      const { addedCount, lastAddedId } = insertTransaction(newDraws);
      
      // Return updated full list
      const rows = db.prepare('SELECT * FROM draws ORDER BY id ASC').all();
      const allDraws = rows.map((row: any) => ({
        id: row.id,
        date: row.date,
        numbers: JSON.parse(row.numbers)
      }));

      let message = '';
      if (addedCount === 1 && lastAddedId) {
        message = `Concurso ${lastAddedId} adicionado com sucesso! Total no banco: ${allDraws.length} sorteios`;
      } else if (addedCount > 1) {
        message = `${addedCount} novos concursos adicionados! Total no banco: ${allDraws.length} sorteios`;
      } else {
        message = `Nenhum novo concurso adicionado (duplicados ignorados). Total no banco: ${allDraws.length} sorteios`;
      }

      res.json({ 
        message,
        data: allDraws 
      });

    } catch (error) {
      console.error('Error adding draws:', error);
      res.status(500).json({ error: 'Failed to add draws' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static(path.join(__dirname, 'dist')));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

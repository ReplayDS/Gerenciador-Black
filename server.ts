import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs-extra';
import multer from 'multer';
import AdmZip from 'adm-zip';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Setup storage directory
const STORAGE_ROOT = path.resolve(__dirname, 'storage');
if (!fs.existsSync(STORAGE_ROOT)) {
  fs.mkdirSync(STORAGE_ROOT, { recursive: true });
}

// Multer for uploads
const upload = multer({ dest: 'uploads/' });

app.use(express.json());

// API: List files
app.get('/api/files', async (req, res) => {
  try {
    const relativePath = (req.query.path as string) || '';
    const fullPath = path.join(STORAGE_ROOT, relativePath);

    // Security check
    if (!fullPath.startsWith(STORAGE_ROOT)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'Path not found' });
    }

    const items = await fs.readdir(fullPath);
    const result = await Promise.all(
      items.map(async (name) => {
        const itemPath = path.join(fullPath, name);
        const stats = await fs.stat(itemPath);
        return {
          name,
          path: path.join(relativePath, name),
          isDirectory: stats.isDirectory(),
          size: stats.size,
          mtime: stats.mtime,
        };
      })
    );

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// API: Get file content
app.get('/api/content', async (req, res) => {
  try {
    const filePath = req.query.path as string;
    const fullPath = path.join(STORAGE_ROOT, filePath);

    if (!fullPath.startsWith(STORAGE_ROOT)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const content = await fs.readFile(fullPath, 'utf-8');
    res.json({ content });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// API: Save file content
app.post('/api/save', async (req, res) => {
  try {
    const { path: filePath, content } = req.body;
    const fullPath = path.join(STORAGE_ROOT, filePath);

    if (!fullPath.startsWith(STORAGE_ROOT)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await fs.writeFile(fullPath, content, 'utf-8');
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// API: Upload files
app.post('/api/upload', upload.array('files'), async (req, res) => {
  try {
    const targetPath = (req.body.path as string) || '';
    const fullTargetPath = path.join(STORAGE_ROOT, targetPath);

    if (!fullTargetPath.startsWith(STORAGE_ROOT)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const files = req.files as any[];
    for (const file of files) {
      const destination = path.join(fullTargetPath, file.originalname);
      await fs.move(file.path, destination, { overwrite: true });
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// API: Extract ZIP
app.post('/api/extract', async (req, res) => {
  try {
    const { path: zipPath } = req.body;
    const fullZipPath = path.join(STORAGE_ROOT, zipPath);
    const extractDir = path.dirname(fullZipPath);

    if (!fullZipPath.startsWith(STORAGE_ROOT)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const zip = new AdmZip(fullZipPath);
    zip.extractAllTo(extractDir, true);

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// API: Move / Rename
app.post('/api/move', async (req, res) => {
  try {
    const { from, to } = req.body;
    const fullFrom = path.join(STORAGE_ROOT, from);
    const fullTo = path.join(STORAGE_ROOT, to);

    if (!fullFrom.startsWith(STORAGE_ROOT) || !fullTo.startsWith(STORAGE_ROOT)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await fs.move(fullFrom, fullTo);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// API: Delete
app.delete('/api/delete', async (req, res) => {
  try {
    const { path: targetPath } = req.body;
    const fullPath = path.join(STORAGE_ROOT, targetPath);

    if (!fullPath.startsWith(STORAGE_ROOT) || fullPath === STORAGE_ROOT) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await fs.remove(fullPath);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// API: Create Directory
app.post('/api/mkdir', async (req, res) => {
  try {
    const { path: targetPath } = req.body;
    const fullPath = path.join(STORAGE_ROOT, targetPath);

    if (!fullPath.startsWith(STORAGE_ROOT)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await fs.mkdir(fullPath, { recursive: true });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
  const distPath = path.join(process.cwd(), 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

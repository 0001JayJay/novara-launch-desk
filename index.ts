
import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import cors from 'cors';
import { buildLaunchReport } from './tools/launch-tools.js';
import type { LaunchInput } from './tools/launch-tools.js';

const app = express();
const port = Number(process.env.PORT || 8787);

app.use(cors());
app.use(express.json({ limit: '12mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'novara-launch-desk',
    mode: 'rules-based',
    keyConfigured: false
  });
});

app.post('/api/launch/stream', (req, res) => {
  try {
    const brief = req.body as LaunchInput;

    if (!brief || !brief.productBrief?.trim()) {
      return res.status(400).json({
        error: 'Add a product or website brief before running the review.'
      });
    }

    const report = buildLaunchReport(brief);

    return res.json({
      success: true,
      text: report
    });
  } catch (error) {
    console.error('Launch review failed:', error);

    return res.status(500).json({
      error: error instanceof Error
        ? error.message
        : 'Unable to generate launch review.'
    });
  }
});

const distPath = path.resolve(process.cwd(), 'dist');

app.use(express.static(distPath));

app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Novara Launch Desk listening on ${port}`);
});

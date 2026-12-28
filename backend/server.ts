import 'dotenv/config';
import multer from 'multer';
import { createBoundedRateLimiter } from './middleware/requestControls';
import express from 'express';
import cors from 'cors';
import apiRoutes from './routes/api';
import { importCSVMedicines } from './db/importCSV';

import { isOriginAllowed, securityHeaders } from './middleware/security';
import { terminateOcrWorkers } from './services/ocrWorker';



// Tables are automatically initialized when db/setup.ts is imported

// Enrich medicines with CSV data (descriptions, side effects)
try {
  console.log('CSV enrichment', importCSVMedicines());
} catch (e) {
  console.warn('CSV import skipped:', (e as Error).message);
}

export const app = express();
app.disable('x-powered-by');
app.use(createBoundedRateLimiter({ windowMs: 60000, limit: 120 }));
const port = process.env.PORT || 4000;

app.use(securityHeaders);
app.use(cors({
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) callback(null, true);
    else callback(new Error('Origin is not allowed'));
  },
}));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

app.use('/api', apiRoutes);

app.use((error: Error, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const status = error instanceof multer.MulterError
    ? (error.code === 'LIMIT_FILE_SIZE' ? 413 : 400)
    : /^(Multipart:|Unexpected end of form|Malformed part header)/.test(error.message) ? 400
    : error.message === 'Origin is not allowed' ? 403
    : [400, 413, 415].includes((error as any).status) ? (error as any).status : 500;
  res.status(status)
    .json({ error: error.message === 'Origin is not allowed'
      ? 'Origin is not allowed.'
      : 'Request failed.' });
});

const server = app.listen(port, () => {
  console.log(`CureLink Backend server running on http://localhost:${port}`);
});

server.requestTimeout = 35000;
server.headersTimeout = 10000;

const shutdown = async () => {
  await terminateOcrWorkers();
  process.exit(0);
};

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);

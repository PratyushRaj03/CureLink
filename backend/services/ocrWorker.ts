import { fork, type ChildProcess } from 'node:child_process';
import path from 'node:path';

export const capacity = Math.min(4, Math.max(1, Math.floor(Number(process.env.OCR_MAX_CONCURRENT) || 2)));
const jobs = new Set<ChildProcess>();

export function recognizePrescription(buffer: Buffer, pdf: boolean,
  timeout = Math.min(60000, Math.max(1000, Number(process.env.OCR_TIMEOUT_MS) || 25000))) {
  return new Promise<string>((resolve, reject) => {
    if (jobs.size >= capacity) return reject(new Error('Capacity'));
    const child = fork(path.join(__dirname, 'extract.cjs'), [], {
      serialization: 'advanced', stdio: 'ignore', execArgv: ['--max-old-space-size=256'],
    });
    jobs.add(child);
    const timer = setTimeout(() => child.kill(), timeout);
    child.once('message', text => {
      if (typeof text === 'string' && text.trim()) resolve(text);
      child.kill();
    });
    child.once('error', () => child.kill());
    child.once('close', () => {
      clearTimeout(timer);
      jobs.delete(child);
      reject(new Error('Extraction failed'));
    });
    child.send({ buffer, pdf });
  });
}

export async function terminateOcrWorkers() {
  for (const child of jobs) child.kill();
}

// Test-only preload for decoder children. No request or result data is recorded.
const v8 = require('node:v8');
const fs = require('node:fs');
const sample = () => {
  const { rss, external, heapUsed } = process.memoryUsage();
  const { malloced_memory } = v8.getHeapStatistics();
  fs.appendFileSync(process.env.SAMPLE_PATH, JSON.stringify({
    rss, external, heapUsed, malloced_memory, maxRSSKiB: process.resourceUsage().maxRSS,
  })+'\n');
};
setInterval(sample, 40).unref();

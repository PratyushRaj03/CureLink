// Bound native decoder lifetime to one child process per upload.
process.once('message', async ({ buffer, pdf }) => {
  let text;
  if (pdf) {
    const { PDFParse } = require('pdf-parse');
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText({ first: 5, pageJoiner: '' });
      if (result.total > 5) throw new Error('Too many pages');
      text = result.text;
    } finally { await parser.destroy(); }
  } else {
    const { width, height } = require('image-size').imageSize(buffer);
    if (!width || !height || width * height > 16000000) throw new Error('Image dimensions');
    const worker = await require('tesseract.js').createWorker('eng');
    try { text = (await worker.recognize(buffer)).data.text; }
    finally { await worker.terminate(); }
  }
  if (text.length > 8000 || text.split(/\r?\n/).length > 120) throw new Error('Text limit');
  process.send(text);
});

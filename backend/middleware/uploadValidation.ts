type UploadFile = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
};

export const validateFileSignature = (file: UploadFile) => {
  const buffer = file.buffer;
  const mime = file.mimetype.toLowerCase();
  const name = file.originalname.toLowerCase();

  if (name.length > 150 || /[\\/:<>\x00-\x1f]|\.\./.test(name)) return false;
  const jpeg = buffer.length >= 3 &&
    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const png = buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );
  const webp = buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('latin1') === 'RIFF' &&
    buffer.subarray(8, 12).toString('latin1') === 'WEBP';
  const pdf = buffer.subarray(0, 5).toString('latin1') === '%PDF-';

  if (mime === 'image/jpeg') return jpeg && /\.(jpg|jpeg)$/i.test(name);
  if (mime === 'image/png') return png && /\.png$/i.test(name);
  if (mime === 'image/webp') return webp && /\.webp$/i.test(name);
  if (mime === 'application/pdf') return pdf && /\.pdf$/i.test(name);
  return false;
};

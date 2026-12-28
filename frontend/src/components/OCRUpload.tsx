import { useState, useEffect, useRef } from 'react';
import { UploadCloud, FileCheck } from 'lucide-react';
import type { PrescriptionAnalysis } from '../types';
import { buildApiUrl } from '../api';

interface Props {
  onStart: () => void;
  onResults: (results: PrescriptionAnalysis) => void;
}

export default function OCRUpload({ onResults, onStart }: Props) {
  const [isHovering, setIsHovering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  const enabled = import.meta.env.DEV && import.meta.env.VITE_SYNTHETIC_OCR === '1'
    && location.hostname === '127.0.0.1'
    && new URL(buildApiUrl('/'), location.href).hostname === '127.0.0.1';

  const MAX_FILE_SIZE_BYTES = 12 * 1024 * 1024;

  const isSupportedFile = (file: File) => {
    const supportedMime = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    return supportedMime.includes(file.type);
  };

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    onStart();
    setFileName(null);
    setLoading(false);
    setUploadError(null);

    if (!enabled) {
      setUploadError('Uploads disabled in this demo.');
      return;
    }
    if (!isSupportedFile(file)) {
      setUploadError('Unsupported file type. Please upload a PDF or image file.');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError('File is too large. Please upload files up to 12MB.');
      return;
    }

    setFileName(file.name);
    setLoading(true);

    const formData = new FormData();
    formData.append('prescription', file);

    try {
      const res = await fetch(buildApiUrl('/api/prescriptions/upload'), {
        method: 'POST',
        body: formData,
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(70000)]),
      });
      if (!res.ok) {
        const errorPayload = await res.json().catch(() => ({ error: 'Upload failed' }));
        throw new Error(errorPayload.error || 'Upload failed');
      }
      const data = (await res.json()) as PrescriptionAnalysis;
      if (!Array.isArray(data.matchedMedicines)) throw new Error('Invalid prescription response');
      if (!controller.signal.aborted) onResults(data);
    } catch (err) {
      if (controller.signal.aborted) return;
      setUploadError(err instanceof Error ? err.message : 'Error uploading prescription.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsHovering(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="glass-card">
      <div
        className={`upload-zone ${isHovering ? 'drag-active' : ''}`}
        role="button"
        aria-disabled={!enabled}
        tabIndex={0}
        aria-label="Upload prescription"
        onDragOver={(e) => { e.preventDefault(); setIsHovering(true); }}
        onDragLeave={() => setIsHovering(false)}
        onDrop={onDrop}
        onClick={() => document.getElementById('fileUpload')?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            document.getElementById('fileUpload')?.click();
          }
        }}
      >
        <input
          id="fileUpload"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
          disabled={!enabled}
          hidden
          onChange={(e) => {
            if (e.target.files?.length) handleFileUpload(e.target.files[0]);
            e.target.value = '';
          }}
        />

        {loading ? (
          <div className="analyzing-state" aria-live="polite">
            <div className="spinner-wrap"><div className="spinner-ring" /></div>
            <h4>Analyzing Prescription...</h4>
            <p>Extracting medicine names using OCR</p>
          </div>
        ) : (
          <div>
            <div className="upload-icon-wrapper">
              <UploadCloud size={32} />
            </div>
            <h4>Upload Your Prescription</h4>
            <p>{enabled ? 'Synthetic test files only. Never upload patient data.' : 'Uploads disabled in this demo.'}</p>
            <p className="file-types">Supports JPG, PNG, PDF</p>
            <p className="file-types">Prescription data is processed in memory and not stored.</p>
            {fileName && (
              <div className="uploaded-file-badge">
                <FileCheck size={14} />
                {fileName}
              </div>
            )}
            {uploadError && (
              <p className="upload-error-text" role="alert">{uploadError}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

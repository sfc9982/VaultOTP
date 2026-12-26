import { useContext, useEffect, useRef, useState } from 'react';
import { Camera, ImageUp, X } from 'lucide-react';
import { LanguageContext } from '../context/LanguageContext';

interface BarcodeResult {
  rawValue: string;
}

interface BarcodeDetectorInstance {
  detect(source: ImageBitmapSource): Promise<BarcodeResult[]>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BarcodeDetectorInstance;
}

function getBarcodeDetector(): BarcodeDetectorConstructor | null {
  const ctor = (globalThis as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }).BarcodeDetector;
  return typeof ctor === 'function' ? ctor : null;
}

interface QrScannerProps {
  onDetect: (value: string) => void;
}

export function QrScanner({ onDetect }: QrScannerProps) {
  const t = useContext(LanguageContext);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const supported = getBarcodeDetector() !== null;

  useEffect(() => {
    if (!cameraOpen) return;
    const Detector = getBarcodeDetector();
    if (!Detector) {
      setError(t.qrScanUnsupported);
      setCameraOpen(false);
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let rafId = 0;
    const detector = new Detector({ formats: ['qr_code'] });

    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const scan = async () => {
          if (cancelled || !videoRef.current) return;
          try {
            const results = await detector.detect(videoRef.current);
            const match = results.find((r) => r.rawValue?.trim());
            if (match && !cancelled) {
              setCameraOpen(false);
              onDetect(match.rawValue.trim());
              return;
            }
          } catch {
            // Ignore transient frame decode errors.
          }
          rafId = requestAnimationFrame(scan);
        };
        rafId = requestAnimationFrame(scan);
      } catch {
        if (!cancelled) {
          setError(t.qrCameraError);
          setCameraOpen(false);
        }
      }
    };

    void start();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((tr) => tr.stop());
    };
  }, [cameraOpen, onDetect, t.qrCameraError, t.qrScanUnsupported]);

  async function handleImageFile(file: File) {
    setError(null);
    const Detector = getBarcodeDetector();
    if (!Detector) {
      setError(t.qrScanUnsupported);
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      try {
        const detector = new Detector({ formats: ['qr_code'] });
        const results = await detector.detect(bitmap);
        const match = results.find((r) => r.rawValue?.trim());
        if (match) onDetect(match.rawValue.trim());
        else setError(t.qrNotFound);
      } finally {
        bitmap.close();
      }
    } catch {
      setError(t.qrNotFound);
    }
  }

  return (
    <div className="qr-scanner-controls">
      <div className="qr-scanner-actions">
        <button
          type="button"
          className="action secondary"
          disabled={!supported}
          title={!supported ? t.qrScanUnsupported : undefined}
          onClick={() => {
            setError(null);
            setCameraOpen((v) => !v);
          }}
        >
          {cameraOpen ? <X size={16} /> : <Camera size={16} />}
          {cameraOpen ? t.importModal.cancel : t.scanCamera}
        </button>
        <button
          type="button"
          className="action secondary"
          disabled={!supported}
          title={!supported ? t.qrScanUnsupported : undefined}
          onClick={() => {
            setError(null);
            fileRef.current?.click();
          }}
        >
          <ImageUp size={16} />
          {t.scanImage}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleImageFile(f);
            e.target.value = '';
          }}
        />
      </div>
      {!supported && <p className="text-xs text-slate-500 dark:text-slate-400">{t.qrScanUnsupported}</p>}
      {error && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</p>}
      {cameraOpen && (
        <div className="qr-video-wrap">
          <video ref={videoRef} playsInline muted className="qr-video" />
        </div>
      )}
    </div>
  );
}

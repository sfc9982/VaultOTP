import { useEffect, useState } from 'react';

let qrcodeModulePromise: Promise<typeof import('qrcode')> | null = null;

function loadQrCode() {
  if (!qrcodeModulePromise) {
    qrcodeModulePromise = import('qrcode').catch((err) => {
      qrcodeModulePromise = null;
      throw err;
    });
  }
  return qrcodeModulePromise;
}

interface QrImage {
  uri: string;
  url: string | null;
}

export function useQrImage(uri: string | undefined, size: 'inline' | 'migration') {
  const [image, setImage] = useState<QrImage | null>(null);
  useEffect(() => {
    if (!uri) {
      setImage(null);
      return;
    }
    let cancelled = false;
    const inline = size === 'inline';
    loadQrCode()
      .then(mod => {
        const api = 'default' in mod && mod.default ? (mod.default as typeof mod) : mod;
        return api.toDataURL(uri, {
          width: inline ? 176 : 280,
          margin: inline ? 1 : 2,
          errorCorrectionLevel: 'M',
          color: { dark: inline ? '#161c26' : '#0f172a', light: '#ffffff' },
        });
      })
      .then(url => { if (!cancelled) setImage({ uri, url }); })
      .catch(() => { if (!cancelled) setImage({ uri, url: null }); });
    return () => { cancelled = true; };
  }, [uri, size]);

  // Effects run after render. Never display or download a previous URI's image.
  const url = image && image.uri === uri ? image.url : undefined;
  return { url, failed: url === null };
}

import { Check, Copy, Download, QrCode, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import React, { useRef } from 'react';

interface QrCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  profileUrl: string;
  displayName: string;
  username: string;
  copied: boolean;
  onCopyLink: () => void;
}

export const QrCodeModal: React.FC<QrCodeModalProps> = ({
  isOpen,
  onClose,
  profileUrl,
  displayName,
  username,
  copied,
  onCopyLink,
}) => {
  const hiddenCanvasRef = useRef<HTMLDivElement | null>(null);

  const handleDownloadQr = () => {
    const canvas = hiddenCanvasRef.current?.querySelector('canvas');
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${username.replace(/^@/, '') || 'sengra'}-links-qr.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="glass-surface relative z-10 w-full max-w-sm rounded-3xl p-6 sm:p-7 text-center"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close QR code dialog"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 border border-violet-400/30 text-violet-300">
              <QrCode className="h-5 w-5" />
            </div>

            <h2 id="qr-modal-title" className="font-display text-xl font-semibold text-white">
              Share {displayName}
            </h2>
            <p className="mt-1 text-xs font-mono text-zinc-400">{username}</p>

            <div className="mt-5 inline-flex items-center justify-center rounded-2xl bg-white p-4 shadow-[0_0_32px_-8px_rgba(139,92,246,0.45)]">
              <QRCodeSVG
                value={profileUrl}
                size={200}
                level="H"
                bgColor="#ffffff"
                fgColor="#11091f"
              />
            </div>

            {/* Offscreen high-res canvas for clean PNG download */}
            <div ref={hiddenCanvasRef} className="hidden" aria-hidden="true">
              <QRCodeCanvas
                value={profileUrl}
                size={512}
                level="H"
                includeMargin
                bgColor="#ffffff"
                fgColor="#11091f"
              />
            </div>

            <p className="mt-4 truncate rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 font-mono text-xs text-zinc-300">
              {profileUrl}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onCopyLink}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.05] hover:bg-white/[0.1] px-4 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-zinc-300" />
                    Copy Link
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadQr}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap shadow-[0_8px_20px_-6px_rgba(124,58,237,0.65)]"
              >
                <Download className="h-4 w-4" />
                Save PNG
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

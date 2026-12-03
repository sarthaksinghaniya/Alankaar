import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export default function Lightbox({ items, currentIndex, onClose, onNavigate }) {
  useEffect(() => {
    if (currentIndex === null || currentIndex < 0) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onNavigate((currentIndex - 1 + items.length) % items.length);
      if (e.key === 'ArrowRight') onNavigate((currentIndex + 1) % items.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentIndex, items.length, onClose, onNavigate]);

  if (currentIndex === null || currentIndex < 0 || !items[currentIndex]) return null;
  const current = items[currentIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/90 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen image viewer"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-5 top-5 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
        aria-label="Close viewer"
      >
        <X className="h-6 w-6" />
      </button>

      {items.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((currentIndex - 1 + items.length) % items.length);
            }}
            className="absolute left-3 sm:left-6 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
            aria-label="Previous image"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((currentIndex + 1) % items.length);
            }}
            className="absolute right-3 sm:right-6 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
            aria-label="Next image"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}

      <div
        className="max-h-[90vh] max-w-5xl flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={current.image_url}
          alt={current.title || current.caption || 'ALANKAAR Photograph'}
          className="max-h-[75vh] w-auto rounded-2xl object-contain shadow-2xl"
        />
        <div className="mt-4 max-w-2xl text-center text-white">
          {current.title && <h3 className="font-serif text-xl font-semibold">{current.title}</h3>}
          {current.caption && <p className="mt-1 text-sm text-white/80">{current.caption}</p>}
          <p className="mt-1.5 text-xs text-tealLight">
            {currentIndex + 1} of {items.length}
            {current.album ? ` · ${current.album}` : ''}
          </p>
        </div>
      </div>
    </div>
  );
}

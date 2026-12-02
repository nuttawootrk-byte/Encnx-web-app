import { useEffect, useState } from 'react';
import { CalendarCheck, ChevronLeft, ChevronRight, MessageCircle, X } from 'lucide-react';
import { formatBaht, getJobTypeShortLabel, getZoneLabel } from '../lib/helpers';
import type { SeekPost } from '../types';

interface CompCardLightboxProps {
  post: SeekPost | null;
  initialIndex?: number;
  isOwner: boolean;
  onClose: () => void;
  onChat: (post: SeekPost) => void;
  onBook: (post: SeekPost) => void;
}

export function CompCardLightbox({
  post,
  initialIndex = 0,
  isOwner,
  onClose,
  onChat,
  onBook,
}: CompCardLightboxProps) {
  const [index, setIndex] = useState(initialIndex);

  useEffect(() => {
    setIndex(initialIndex);
  }, [initialIndex, post?.id]);

  useEffect(() => {
    if (!post) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        setIndex((i) => (i + 1) % Math.max(1, post.compCardPhotos.length));
      }
      if (e.key === 'ArrowLeft') {
        setIndex((i) => (i - 1 + Math.max(1, post.compCardPhotos.length)) % Math.max(1, post.compCardPhotos.length));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [post, onClose]);

  if (!post) return null;

  const photos = post.compCardPhotos || [];
  const currentPhoto = photos[index] || photos[0] || '';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1B0D15]/95 backdrop-blur-sm flex flex-col"
      onClick={onClose}
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between px-4 sm:px-6 py-3.5 text-white border-b border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="font-display font-semibold text-base truncate">{post.talentName}</p>
          <p className="text-xs text-white/75 truncate">
            {getZoneLabel(post.zone, post.customZoneLabel)} · {post.availableTimeLabel} ·{' '}
            <span className="tabular-nums font-medium text-[#FFD6E5]">
              {formatBaht(post.expectedRate)}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {photos.length > 1 && (
            <span className="text-xs text-white/80 tabular-nums">
              {index + 1} / {photos.length}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างรูปภาพ"
            className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Photo Stage */}
      <div
        className="flex-1 relative flex items-center justify-center p-3 sm:p-6 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {currentPhoto ? (
          <img
            src={currentPhoto}
            alt={`คอมการ์ด ${post.talentName} รูปที่ ${index + 1}`}
            referrerPolicy="no-referrer"
            className="max-h-full max-w-full object-contain rounded-2xl shadow-2xl"
          />
        ) : (
          <div className="w-72 h-96 rounded-2xl bg-[#2D1623] flex items-center justify-center text-white/70 text-sm">
            ไม่มีรูปภาพ
          </div>
        )}

        {photos.length > 1 && (
          <>
            <button
              type="button"
              aria-label="รูปก่อนหน้า"
              onClick={() => setIndex((i) => (i - 1 + photos.length) % photos.length)}
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              aria-label="รูปถัดไป"
              onClick={() => setIndex((i) => (i + 1) % photos.length)}
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Details & Actions */}
      <div
        className="bg-[#2D1623] border-t border-white/10 px-4 sm:px-6 py-4 space-y-3 pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {photos.length > 1 && (
          <div className="flex items-center justify-center gap-2 overflow-x-auto no-scrollbar">
            {photos.map((src, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                className={`w-12 h-14 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                  i === index ? 'border-[#EC4899] opacity-100' : 'border-transparent opacity-55 hover:opacity-80'
                }`}
              >
                <img
                  src={src}
                  alt={`รูปย่อ ${i + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        <div className="max-w-2xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-white space-y-0.5 min-w-0">
            <p className="text-sm font-medium truncate">{post.headline}</p>
            <p className="text-xs text-white/75">
              {post.jobTypes.map(getJobTypeShortLabel).join(' · ')}
              {post.customTagLabel ? ` · ${post.customTagLabel}` : ''}
            </p>
            {post.notes && (
              <p className="text-xs text-white/65 line-clamp-2">{post.notes}</p>
            )}
          </div>

          {!isOwner && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onChat(post);
                }}
                className="flex-1 sm:flex-initial min-h-[44px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>ทักแชต</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBook(post);
                }}
                className="flex-1 sm:flex-initial min-h-[44px] px-5 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>จองงาน</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

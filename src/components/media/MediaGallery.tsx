import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Play, Image as ImageIcon, Video } from 'lucide-react';
import type { IssueImage, IssueVideo } from '@/types';

interface MediaGalleryProps {
  images?: IssueImage[];
  videos?: IssueVideo[];
  title: string;
}

export default function MediaGallery({ images = [], videos = [], title }: MediaGalleryProps) {
  const items = [
    ...images.map((img) => ({ type: 'image' as const, url: img.image_url, id: img.id })),
    ...videos.map((vid) => ({ type: 'video' as const, url: vid.video_url, id: vid.id })),
  ];

  const [activeIndex, setActiveIndex] = useState(0);

  if (items.length === 0) return null;

  const active = items[activeIndex];

  const goPrev = () => setActiveIndex((i) => (i === 0 ? items.length - 1 : i - 1));
  const goNext = () => setActiveIndex((i) => (i === items.length - 1 ? 0 : i + 1));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative rounded-2xl overflow-hidden bg-neutral-900 shadow-xl"
    >
      <div className="relative aspect-video max-h-[480px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0"
          >
            {active.type === 'image' ? (
              <img
                src={active.url}
                alt={title}
                className="w-full h-full object-contain bg-neutral-950"
              />
            ) : (
              <video
                src={active.url}
                className="w-full h-full object-contain bg-neutral-950"
                controls
                preload="metadata"
              />
            )}
          </motion.div>
        </AnimatePresence>

        {items.length > 1 && (
          <>
            <button
              onClick={goPrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={goNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-black/50 text-white text-xs font-medium">
          {activeIndex + 1} / {items.length}
        </div>
      </div>

      {items.length > 1 && (
        <div className="flex gap-2 p-3 bg-neutral-900/80 overflow-x-auto">
          {items.map((item, index) => (
            <button
              key={item.id}
              onClick={() => setActiveIndex(index)}
              className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden ring-2 transition-all ${
                index === activeIndex
                  ? 'ring-primary-500 scale-105'
                  : 'ring-transparent opacity-70 hover:opacity-100'
              }`}
            >
              {item.type === 'image' ? (
                <img src={item.url} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-neutral-800 flex items-center justify-center">
                  <Play className="w-5 h-5 text-white" />
                </div>
              )}
              <span className="absolute bottom-0.5 right-0.5">
                {item.type === 'image' ? (
                  <ImageIcon className="w-3 h-3 text-white drop-shadow" />
                ) : (
                  <Video className="w-3 h-3 text-white drop-shadow" />
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
}

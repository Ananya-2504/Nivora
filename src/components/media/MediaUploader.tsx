import { Camera, Video, X, Play, Image as ImageIcon } from 'lucide-react';

interface MediaUploaderProps {
  imageUrls: string[];
  video: File | null;
  videoUrl: string | null;
  onImageSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onVideoSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: (index: number) => void;
  onRemoveVideo: () => void;
}

export default function MediaUploader({
  imageUrls,
  video,
  videoUrl,
  onImageSelect,
  onVideoSelect,
  onRemoveImage,
  onRemoveVideo,
}: MediaUploaderProps) {
  return (
    <div className="space-y-6">
      <div>
        <label className="label flex items-center gap-2">
          <ImageIcon className="w-4 h-4" />
          Photos (up to 5)
        </label>
        <label className="mt-2 flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-neutral-300 dark:border-neutral-600 rounded-xl cursor-pointer bg-neutral-50 dark:bg-neutral-800/50 hover:border-primary-500 hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-all group">
          <Camera className="w-8 h-8 text-neutral-400 group-hover:text-primary-500 mb-2 transition-colors" />
          <span className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
            Drop photos or click to browse
          </span>
          <span className="text-xs text-neutral-500 mt-1">JPG, PNG, WebP</span>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={onImageSelect}
            className="hidden"
          />
        </label>

        {imageUrls.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mt-4">
            {imageUrls.map((url, index) => (
              <div key={url} className="relative group aspect-square">
                <img
                  src={url}
                  alt={`Preview ${index + 1}`}
                  className="w-full h-full object-cover rounded-xl ring-2 ring-neutral-200 dark:ring-neutral-700"
                />
                {index === 0 && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide bg-primary-600 text-white rounded-full">
                    Cover
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onRemoveImage(index)}
                  className="absolute -top-2 -right-2 w-7 h-7 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <label className="label flex items-center gap-2">
          <Video className="w-4 h-4" />
          Video (optional, max 100MB)
        </label>
        {!videoUrl ? (
          <label className="mt-2 flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-neutral-300 dark:border-neutral-600 rounded-xl cursor-pointer bg-neutral-50 dark:bg-neutral-800/50 hover:border-secondary-500 hover:bg-secondary-50/50 dark:hover:bg-secondary-900/10 transition-all group">
            <Video className="w-8 h-8 text-neutral-400 group-hover:text-secondary-500 mb-2 transition-colors" />
            <span className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
              Upload a short video of the issue
            </span>
            <span className="text-xs text-neutral-500 mt-1">MP4, MOV, WebM</span>
            <input
              type="file"
              accept="video/*"
              onChange={onVideoSelect}
              className="hidden"
            />
          </label>
        ) : (
          <div className="relative mt-2 rounded-xl overflow-hidden bg-neutral-900 aspect-video max-w-md">
            <video
              src={videoUrl}
              className="w-full h-full object-contain"
              controls
              preload="metadata"
            />
            <button
              type="button"
              onClick={onRemoveVideo}
              className="absolute top-3 right-3 w-8 h-8 bg-black/60 hover:bg-red-500 text-white rounded-full flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            {video && (
              <div className="absolute bottom-3 left-3 flex items-center gap-2 px-3 py-1.5 bg-black/60 text-white text-xs rounded-full">
                <Play className="w-3 h-3" />
                {(video.size / (1024 * 1024)).toFixed(1)} MB
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

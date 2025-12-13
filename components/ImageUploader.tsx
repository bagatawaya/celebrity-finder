import React, { useRef } from 'react';
import { UploadIcon } from './Icons';

interface ImageUploaderProps {
  onImageUpload: (file: File) => void;
  onRemoveImage: () => void;
  imageUrl: string | null;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageUpload, onRemoveImage, imageUrl }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      const file = Array.from(event.target.files).find((f: File) => f.type.startsWith('image/'));
      if (file) {
        onImageUpload(file);
      }
    }
    // Reset file input to allow uploading the same file again
    event.target.value = '';
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full">
        {imageUrl ? (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-2xl soft-card border border-white/5">
              <img
                src={imageUrl}
                alt="Upload preview"
                className="w-full h-[260px] sm:h-[320px] object-cover rounded-2xl"
              />
              <div className="floating-badge text-xs">Ready to analyze</div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleClick}
                className="btn-secondary w-full sm:w-auto px-4 py-3"
              >
                Replace photo
              </button>
              <button
                onClick={onRemoveImage}
                className="w-full sm:w-auto px-4 py-3 bg-red-900/60 border border-red-500/40 text-red-50 rounded-xl font-semibold hover:bg-red-800/70 transition"
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div
            onClick={handleClick}
            className="upload-drop w-full min-h-[220px] sm:min-h-[260px] rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 p-5 sm:p-6 pb-14 relative overflow-hidden"
          >
            <div className="text-center text-gray-200 space-y-3 max-w-sm">
              <div className="mx-auto w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-500/60 to-cyan-400/50 flex items-center justify-center shadow-lg shadow-purple-500/25">
                <UploadIcon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xl font-semibold">Drag & drop your photo</p>
                <p className="text-sm text-gray-400">Or tap to browse — best results with one clear, front-facing image.</p>
              </div>
              <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.15em] text-gray-400">
                <span className="w-6 h-px bg-gradient-to-r from-transparent via-purple-400 to-transparent" />
                Upload 1 image
                <span className="w-6 h-px bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
              </div>
            </div>
            <div className="absolute inset-x-5 bottom-5 text-[12px] text-gray-400/80 space-y-1 text-center">
              <p>Best results with a clear, front-facing photo</p>
              <p>No filters. No sunglasses.</p>
            </div>
          </div>
        )}
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/*"
      />
    </div>
  );
};

export default ImageUploader;

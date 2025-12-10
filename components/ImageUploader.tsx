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
    <div className="flex flex-col items-center">
      <div className="w-full max-w-sm">
        {imageUrl ? (
            <div className="mb-4">
                <div className="relative group aspect-square">
                    <img src={imageUrl} alt="Upload preview" className="w-full h-full object-cover rounded-lg" />
                </div>
                <div className="mt-4 flex justify-center gap-4">
                    <button onClick={handleClick} className="px-4 py-2 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 transition">
                        Change Photo
                    </button>
                    <button onClick={onRemoveImage} className="px-4 py-2 bg-red-800 text-white font-semibold rounded-lg hover:bg-red-900 transition">
                        Remove
                    </button>
                </div>
            </div>
        ) : (
          <div
            onClick={handleClick}
            className="w-full aspect-square border-2 border-dashed border-gray-500 rounded-lg flex items-center justify-center cursor-pointer hover:border-purple-400 hover:bg-gray-800 transition-all duration-300 bg-gray-900/50 mb-4"
          >
            <div className="text-center text-gray-400">
              <UploadIcon className="w-10 h-10 mx-auto" />
              <p className="mt-2 text-lg">Click to upload 1 photo</p>
              <p className="text-sm">Or drag and drop</p>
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
      
      <div className="text-xs text-gray-500 mt-4 text-center space-y-1 max-w-sm">
        <p>
          <strong>Photo Tips:</strong> Use a clear, front-facing photo for the best match!
        </p>
        <p>
          We do not store your images.
        </p>
      </div>
    </div>
  );
};

export default ImageUploader;

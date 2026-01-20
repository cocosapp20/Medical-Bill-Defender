'use client';

// Upload Dropzone Component - Editorial Style
// Handles drag-and-drop and click-to-upload for medical bills

import { useState, useCallback, useRef } from 'react';

interface UploadedFile {
  file: File;
  preview: string;
  id: string;
}

interface UploadDropzoneProps {
  onFilesUploaded: (files: UploadedFile[]) => void;
  existingFiles?: UploadedFile[];
  maxFiles?: number;
  maxSizeMB?: number;
}

export function UploadDropzone({
  onFilesUploaded,
  existingFiles = [],
  maxFiles = 5,
  maxSizeMB = 20,
}: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState<UploadedFile[]>(existingFiles);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const acceptedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/heic',
    'image/heif',
  ];

  const validateFile = (file: File): string | null => {
    if (!acceptedTypes.includes(file.type)) {
      return `${file.name} is not a supported file type. Please upload PDF or image files.`;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      return `${file.name} is too large. Maximum file size is ${maxSizeMB}MB.`;
    }
    return null;
  };

  const createPreview = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      if (file.type === 'application/pdf') {
        resolve('/pdf-icon.svg');
      } else {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      }
    });
  };

  const processFiles = async (fileList: FileList) => {
    setError(null);
    const newFiles: UploadedFile[] = [];

    if (files.length + fileList.length > maxFiles) {
      setError(`You can only upload up to ${maxFiles} files.`);
      return;
    }

    setIsUploading(true);

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const validationError = validateFile(file);

      if (validationError) {
        setError(validationError);
        setIsUploading(false);
        return;
      }

      const preview = await createPreview(file);
      newFiles.push({
        file,
        preview,
        id: `${file.name}-${Date.now()}-${i}`,
      });
    }

    const updatedFiles = [...files, ...newFiles];
    setFiles(updatedFiles);
    setIsUploading(false);
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  }, [files]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
    }
  }, [files]);

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setError(null);
  }, []);

  const handleContinue = () => {
    if (files.length > 0) {
      onFilesUploaded(files);
    }
  };

  return (
    <div className="space-y-6">
      {/* Dropzone - Editorial Style */}
      <div
        className={`relative border-2 border-dashed p-12 text-center cursor-pointer transition-all ${
          isDragging
            ? 'border-coral-500 bg-coral-50/50'
            : 'border-charcoal-200 hover:border-charcoal-400 bg-white'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.heic,.heif"
          multiple
          onChange={handleFileInput}
          className="hidden"
        />

        {/* Upload Icon */}
        <div className="w-16 h-16 mx-auto mb-6 border-2 border-charcoal-200 flex items-center justify-center">
          <svg
            className={`w-8 h-8 ${isDragging ? 'text-coral-500' : 'text-charcoal-400'}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
            />
          </svg>
        </div>

        <h3 className="font-display text-xl text-charcoal-800 mb-2">
          {isDragging ? 'Drop your files here' : 'Drag and drop your bill'}
        </h3>
        <p className="text-charcoal-500 mb-6">or click to browse files</p>

        <div className="flex flex-wrap justify-center gap-3 text-xs">
          <span className="px-3 py-1 border border-charcoal-200 text-charcoal-500">PDF</span>
          <span className="px-3 py-1 border border-charcoal-200 text-charcoal-500">JPG</span>
          <span className="px-3 py-1 border border-charcoal-200 text-charcoal-500">PNG</span>
          <span className="px-3 py-1 border border-charcoal-200 text-charcoal-500">HEIC</span>
          <span className="text-charcoal-400 self-center ml-2">Up to {maxSizeMB}MB</span>
        </div>

        {isUploading && (
          <div className="absolute inset-0 bg-white/90 flex items-center justify-center">
            <div className="flex items-center gap-3">
              <svg className="animate-spin w-5 h-5 text-charcoal-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span className="text-charcoal-700">Processing...</span>
            </div>
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 border-l-2 border-red-500 bg-red-50 text-red-700 text-sm">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            {error}
          </div>
        </div>
      )}

      {/* Uploaded Files List */}
      {files.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-4">
            <div className="w-12 h-px bg-sage-500"></div>
            <span className="text-[0.75rem] uppercase tracking-[0.2em] text-sage-600">
              Uploaded ({files.length}/{maxFiles})
            </span>
          </div>

          {files.map((uploadedFile, index) => (
            <div
              key={uploadedFile.id}
              className="flex items-center gap-4 p-4 border border-charcoal-100 bg-white"
            >
              {/* Number */}
              <span className="font-display text-2xl text-charcoal-200">
                {String(index + 1).padStart(2, '0')}
              </span>

              {/* Preview */}
              <div className="w-12 h-12 border border-charcoal-100 flex items-center justify-center overflow-hidden bg-cream-50">
                {uploadedFile.file.type === 'application/pdf' ? (
                  <svg className="w-6 h-6 text-coral-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <img src={uploadedFile.preview} alt="Preview" className="w-full h-full object-cover" />
                )}
              </div>

              {/* File Info */}
              <div className="flex-1 min-w-0">
                <p className="text-charcoal-800 font-medium truncate">{uploadedFile.file.name}</p>
                <p className="text-sm text-charcoal-400">
                  {(uploadedFile.file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>

              {/* Remove Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(uploadedFile.id);
                }}
                className="p-2 text-charcoal-400 hover:text-coral-500 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Continue Button */}
      <button
        onClick={handleContinue}
        disabled={files.length === 0}
        className={`w-full py-4 font-medium text-lg transition-all flex items-center justify-center gap-3 ${
          files.length > 0
            ? 'bg-charcoal-800 text-cream-50 hover:bg-charcoal-900'
            : 'bg-charcoal-100 text-charcoal-400 cursor-not-allowed'
        }`}
      >
        Continue to Details
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
        </svg>
      </button>

      {/* Help Text */}
      <div className="text-center text-sm text-charcoal-500">
        <p>
          Need an itemized bill?{' '}
          <a href="/guide/itemized-bill" className="text-charcoal-800 hover:text-coral-600 underline transition-colors">
            Learn how to request one
          </a>
        </p>
      </div>
    </div>
  );
}

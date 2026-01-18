'use client';

import { useCallback, useState, useRef } from 'react';
import { Upload, FileText, Image, X, AlertCircle, Camera } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FileDropZoneProps {
  onFileSelect: (file: File) => void;
  accept?: string[];
  maxSizeMB?: number;
  disabled?: boolean;
}

const ALLOWED_TYPES = {
  'application/pdf': { ext: 'PDF', icon: FileText },
  'image/jpeg': { ext: 'JPG', icon: Image },
  'image/png': { ext: 'PNG', icon: Image },
};

export function FileDropZone({
  onFileSelect,
  accept = ['application/pdf', 'image/jpeg', 'image/png'],
  maxSizeMB = 20,
  disabled = false,
}: FileDropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const validateFile = useCallback(
    (file: File): string | null => {
      // Check file type
      if (!accept.includes(file.type)) {
        const allowedExts = accept
          .map((type) => ALLOWED_TYPES[type as keyof typeof ALLOWED_TYPES]?.ext)
          .filter(Boolean)
          .join(', ');
        return `Invalid file type. Allowed: ${allowedExts}`;
      }

      // Check file size
      const maxSizeBytes = maxSizeMB * 1024 * 1024;
      if (file.size > maxSizeBytes) {
        return `File too large. Maximum size: ${maxSizeMB}MB`;
      }

      return null;
    },
    [accept, maxSizeMB]
  );

  const handleFile = useCallback(
    (file: File) => {
      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        setSelectedFile(null);
        return;
      }

      setError(null);
      setSelectedFile(file);
      onFileSelect(file);
    },
    [validateFile, onFileSelect]
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!disabled) {
        setIsDragOver(true);
      }
    },
    [disabled]
  );

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);

      if (disabled) return;

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        handleFile(files[0]);
      }
    },
    [disabled, handleFile]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        handleFile(files[0]);
      }
    },
    [handleFile]
  );

  const handleClick = useCallback(() => {
    if (!disabled) {
      inputRef.current?.click();
    }
  }, [disabled]);

  const handleCameraClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!disabled) {
        cameraRef.current?.click();
      }
    },
    [disabled]
  );

  const clearSelection = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedFile(null);
    setError(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    if (cameraRef.current) {
      cameraRef.current.value = '';
    }
  }, []);

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const FileIcon = selectedFile
    ? ALLOWED_TYPES[selectedFile.type as keyof typeof ALLOWED_TYPES]?.icon || FileText
    : Upload;

  return (
    <div className="w-full">
      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative flex flex-col items-center justify-center w-full min-h-[200px] p-8',
          'border-2 border-dashed rounded-xl transition-all cursor-pointer',
          disabled && 'opacity-50 cursor-not-allowed',
          isDragOver
            ? 'border-cyan-400 bg-cyan-500/10'
            : selectedFile
            ? 'border-green-500/50 bg-green-500/5'
            : error
            ? 'border-red-500/50 bg-red-500/5'
            : 'border-slate-600 hover:border-cyan-500/50 hover:bg-slate-800/50'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept.join(',')}
          onChange={handleInputChange}
          disabled={disabled}
          className="hidden"
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleInputChange}
          disabled={disabled}
          className="hidden"
        />

        {selectedFile ? (
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              <div className="w-16 h-16 rounded-lg bg-green-500/20 flex items-center justify-center">
                <FileIcon className="w-8 h-8 text-green-400" />
              </div>
              <button
                onClick={clearSelection}
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-700 hover:bg-slate-600 flex items-center justify-center"
              >
                <X className="w-4 h-4 text-slate-300" />
              </button>
            </div>
            <div className="text-center">
              <p className="font-medium text-white truncate max-w-[250px]">
                {selectedFile.name}
              </p>
              <p className="text-sm text-slate-400">{formatFileSize(selectedFile.size)}</p>
            </div>
            <p className="text-sm text-green-400">Ready to upload</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-lg bg-slate-700/50 flex items-center justify-center">
              <Upload className="w-8 h-8 text-slate-400" />
            </div>
            <div className="text-center">
              <p className="font-medium text-white mb-1">
                Drop your medical bill here
              </p>
              <p className="text-sm text-slate-400">
                or click to browse files
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>PDF, JPG, PNG</span>
              <span>|</span>
              <span>Max {maxSizeMB}MB</span>
            </div>
            <button
              onClick={handleCameraClick}
              className="flex items-center gap-2 px-4 py-2 bg-slate-700/50 hover:bg-slate-700 rounded-lg text-sm text-slate-300 transition-colors"
            >
              <Camera className="w-4 h-4" />
              Take Photo
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 mt-3 text-red-400 text-sm">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}
    </div>
  );
}

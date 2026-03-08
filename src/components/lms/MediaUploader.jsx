// src/components/lms/MediaUploader.jsx
// Media Uploader Component for LMS
// Handles uploads to Cloudinary with database tracking

'use client';

import React, { useState, useRef } from 'react';
import { uploadFile } from '@/lib/cloudinary-media.js';

export function MediaUploader({
  onUploadComplete,
  fileType = 'pdf',
  maxSizeMB = 100,
  isVoiceNote = false,
  lessonId = null,
  bookId = null
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = async (e) => {
    try {
      setError(null);
      const file = e.target.files?.[0];

      if (!file) return;

      // Validate file size
      const fileSizeMB = file.size / (1024 * 1024);
      if (fileSizeMB > maxSizeMS) {
        setError(`File is too large. Max size: ${maxSizeMS}MB`);
        return;
      }

      // Upload to Cloudinary
      setUploading(true);
      setProgress(0);

      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET);

      // Simulate progress (in production, use Cloudinary's progress callbacks)
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 10, 90));
      }, 200);

      // Upload to Cloudinary using fetch (or cloudinary-core library)
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
        {
          method: 'POST',
          body: formData
        }
      );

      clearInterval(progressInterval);
      setProgress(100);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Upload failed');
      }

      // Track upload in database
      const trackResponse = await fetch('/api/lms/media/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          fileType: fileType,
          fileSizeBytes: file.size,
          mimeType: file.type,
          cloudinaryPublicId: data.public_id,
          cloudinaryUrl: data.secure_url,
          duration: data.duration || null,
          width: data.width || null,
          height: data.height || null,
          lessonId: lessonId,
          bookId: bookId,
          isVoiceNote: isVoiceNote
        })
      });

      const trackData = await trackResponse.json();

      if (!trackResponse.ok) {
        throw new Error(trackData.error || 'Failed to track upload');
      }

      onUploadComplete?.(trackData.data);
      setProgress(0);
    } catch (err) {
      setError(err.message || 'Upload failed');
      setProgress(0);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Upload {fileType.toUpperCase()}
        </label>

        <div
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition ${
            uploading
              ? 'border-blue-300 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400 bg-white'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileSelect}
            disabled={uploading}
            className="hidden"
            accept={getFileAccept(fileType)}
          />

          {uploading ? (
            <div className="space-y-3">
              <p className="text-sm font-medium text-gray-900">Uploading...</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-600">{progress}%</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-900">
                {getFileEmoji(fileType)} Click to upload or drag and drop
              </p>
              <p className="text-xs text-gray-600">
                Max size: {maxSizeMS}MB
              </p>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}
    </div>
  );
}

// Voice Note Recorder Component
export function VoiceNoteRecorder({ onRecordComplete, lessonId }) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [uploading, setUploading] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/mp3' });
        setRecordedBlob(blob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      alert('Error accessing microphone: ' + error.message);
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  const uploadVoiceNote = async () => {
    if (!recordedBlob) return;

    try {
      setUploading(true);

      // Create form data for Cloudinary upload
      const formData = new FormData();
      formData.append('file', recordedBlob, 'voice-note.mp3');
      formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/video/upload`,
        {
          method: 'POST',
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Upload failed');
      }

      // Track in database
      const trackResponse = await fetch('/api/lms/media/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: `voice-note-${Date.now()}`,
          fileType: 'audio',
          fileSizeBytes: recordedBlob.size,
          mimeType: 'audio/mp3',
          cloudinaryPublicId: data.public_id,
          cloudinaryUrl: data.secure_url,
          duration: data.duration || null,
          isVoiceNote: true,
          voiceNoteLessonId: lessonId
        })
      });

      const trackData = await trackResponse.json();

      if (!trackResponse.ok) {
        throw new Error(trackData.error || 'Failed to track upload');
      }

      onRecordComplete?.(trackData.data);
      setRecordedBlob(null);
    } catch (error) {
      alert('Error uploading voice note: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-gray-700">
        🎤 Record Voice Note
      </label>

      <div className="border rounded-lg p-6 space-y-4 bg-gray-50">
        {!recordedBlob ? (
          <button
            onClick={isRecording ? stopRecording : startRecording}
            disabled={uploading}
            className={`w-full py-3 rounded-lg font-medium text-white transition ${
              isRecording
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-green-600 hover:bg-green-700'
            } disabled:opacity-50`}
          >
            {isRecording ? '⏹️ Stop Recording' : '🎙️ Start Recording'}
          </button>
        ) : (
          <div className="space-y-4">
            <audio controls className="w-full">
              <source src={URL.createObjectURL(recordedBlob)} type="audio/mp3" />
            </audio>
            <div className="flex gap-2">
              <button
                onClick={() => setRecordedBlob(null)}
                className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
              >
                🔄 Re-record
              </button>
              <button
                onClick={uploadVoiceNote}
                disabled={uploading}
                className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {uploading ? '⏳ Uploading...' : '📤 Upload'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Helper functions
function getFileAccept(fileType) {
  const accepts = {
    pdf: '.pdf',
    image: 'image/*',
    video: 'video/*',
    audio: 'audio/*',
    document: '.pdf,.doc,.docx,.txt'
  };
  return accepts[fileType] || '*';
}

function getFileEmoji(fileType) {
  const emojis = {
    pdf: '📄',
    image: '🖼️',
    video: '🎥',
    audio: '🎵',
    document: '📝'
  };
  return emojis[fileType] || '📁';
}

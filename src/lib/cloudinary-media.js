// src/lib/cloudinary-media.js
// Cloudinary integration for LMS media management
// Handles PDFs, images, videos, voice notes

import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// ============================================================================
// UPLOAD FUNCTIONS
// ============================================================================

/**
 * Upload file to Cloudinary
 * @param {Buffer|Stream} file - File to upload
 * @param {string} fileName - Original filename
 * @param {Object} options - Upload options
 */
export async function uploadFile(file, fileName, options = {}) {
  try {
    const folder = process.env.CLOUDINARY_FOLDER || 'almuntahha-lms';
    
    const uploadOptions = {
      folder: folder,
      resource_type: 'auto', // Auto-detect type
      public_id: options.publicId || generatePublicId(fileName),
      overwrite: false,
      invalidate: true,
      ...options
    };

    // If file is a buffer, convert to stream
    const fileStream = Buffer.isBuffer(file) 
      ? Buffer.from(file)
      : file;

    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );

      if (Buffer.isBuffer(fileStream)) {
        uploadStream.end(fileStream);
      } else {
        fileStream.pipe(uploadStream);
      }
    });

    return {
      success: true,
      publicId: result.public_id,
      url: result.secure_url,
      format: result.format,
      resourceType: result.resource_type,
      fileSize: result.bytes,
      duration: result.duration || null,
      width: result.width || null,
      height: result.height || null
    };
  } catch (error) {
    console.error('Error uploading file to Cloudinary:', error);
    throw error;
  }
}

/**
 * Upload PDF file
 */
export async function uploadPDF(file, fileName, options = {}) {
  try {
    return await uploadFile(file, fileName, {
      resource_type: 'raw',
      ...options
    });
  } catch (error) {
    console.error('Error uploading PDF:', error);
    throw error;
  }
}

/**
 * Upload image
 */
export async function uploadImage(file, fileName, options = {}) {
  try {
    return await uploadFile(file, fileName, {
      resource_type: 'image',
      transformation: [
        { quality: 'auto' },
        { fetch_format: 'auto' }
      ],
      ...options
    });
  } catch (error) {
    console.error('Error uploading image:', error);
    throw error;
  }
}

/**
 * Upload video
 */
export async function uploadVideo(file, fileName, options = {}) {
  try {
    return await uploadFile(file, fileName, {
      resource_type: 'video',
      chunk_size: 6000000, // 6MB chunks for large files
      eager: [
        { width: 300, height: 300, crop: 'fill', quality: 'auto', fetch_format: 'auto' }
      ],
      eager_async: true,
      ...options
    });
  } catch (error) {
    console.error('Error uploading video:', error);
    throw error;
  }
}

/**
 * Upload audio/voice note
 */
export async function uploadAudio(file, fileName, options = {}) {
  try {
    return await uploadFile(file, fileName, {
      resource_type: 'video', // Cloudinary treats audio as video
      ...options
    });
  } catch (error) {
    console.error('Error uploading audio:', error);
    throw error;
  }
}

/**
 * Upload voice note from base64 or blob
 */
export async function uploadVoiceNote(audioData, fileName, options = {}) {
  try {
    // If it's a data URL, extract base64
    let dataToUpload = audioData;
    if (typeof audioData === 'string' && audioData.startsWith('data:')) {
      dataToUpload = audioData;
    }

    const folder = process.env.CLOUDINARY_FOLDER || 'almuntahha-lms';
    const result = await cloudinary.uploader.upload(dataToUpload, {
      folder: `${folder}/voice-notes`,
      resource_type: 'video',
      public_id: options.publicId || generatePublicId(fileName || 'voicenote'),
      ...options
    });

    return {
      success: true,
      publicId: result.public_id,
      url: result.secure_url,
      duration: result.duration || null,
      fileSize: result.bytes
    };
  } catch (error) {
    console.error('Error uploading voice note:', error);
    throw error;
  }
}

// ============================================================================
// DELETE & MANAGEMENT FUNCTIONS
// ============================================================================

/**
 * Delete file from Cloudinary
 */
export async function deleteFile(publicId, resourceType = 'image') {
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType
    });
    return result.result === 'ok';
  } catch (error) {
    console.error('Error deleting file from Cloudinary:', error);
    throw error;
  }
}

/**
 * Get file URL with transformations
 */
export function getFileUrl(publicId, resourceType = 'image', transformations = {}) {
  try {
    let url = cloudinary.url(publicId, {
      secure: true,
      resource_type: resourceType,
      ...transformations
    });
    return url;
  } catch (error) {
    console.error('Error generating file URL:', error);
    return null;
  }
}

/**
 * Get image thumbnail
 */
export function getImageThumbnail(publicId, width = 300, height = 300) {
  return getFileUrl(publicId, 'image', {
    width,
    height,
    crop: 'fill',
    quality: 'auto',
    fetch_format: 'auto'
  });
}

/**
 * Get video thumbnail
 */
export function getVideoThumbnail(publicId, time = 1) {
  return getFileUrl(publicId, 'video', {
    width: 300,
    height: 300,
    crop: 'fill',
    quality: 'auto',
    fetch_format: 'auto'
  });
}

/**
 * Get optimized video URL for streaming
 */
export function getVideoStreamUrl(publicId, quality = 'auto') {
  return getFileUrl(publicId, 'video', {
    quality: quality,
    fetch_format: 'auto',
    flags: 'progressive'
  });
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Generate unique public ID for files
 */
function generatePublicId(fileName) {
  const timestamp = Date.now();
  const basename = fileName.split('.')[0].substring(0, 20);
  return `${basename}-${timestamp}`;
}

/**
 * Get file extension from mime type
 */
export function getExtensionFromMimeType(mimeType) {
  const mimeMap = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'video/mp4': 'mp4',
    'audio/mpeg': 'mp3',
    'audio/wav': 'wav',
    'audio/m4a': 'm4a',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx'
  };
  return mimeMap[mimeType] || 'unknown';
}

/**
 * Validate file type for upload
 */
export function validateFileType(mimeType, allowedTypes = []) {
  if (allowedTypes.length === 0) {
    // Default allowed types
    allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/gif',
      'video/mp4',
      'video/webm',
      'audio/mpeg',
      'audio/wav',
      'audio/m4a'
    ];
  }
  return allowedTypes.includes(mimeType);
}

/**
 * Validate file size
 */
export function validateFileSize(fileSizeBytes, maxSizeMB = 100) {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  return fileSizeBytes <= maxSizeBytes;
}

/**
 * Generate transformation for image optimization
 */
export function generateImageTransformations() {
  return {
    quality: 'auto',
    fetch_format: 'auto',
    dpr: 'auto'
  };
}

/**
 * Generate transformation for video optimization
 */
export function generateVideoTransformations(quality = 'auto') {
  return {
    quality: quality,
    fetch_format: 'auto',
    flags: 'progressive'
  };
}

// ============================================================================
// BATCH OPERATIONS
// ============================================================================

/**
 * Upload multiple files
 */
export async function uploadMultipleFiles(files, uploadFunction = uploadFile) {
  try {
    const results = await Promise.allSettled(
      files.map(file => uploadFunction(file.buffer, file.originalName))
    );

    return {
      successful: results.filter(r => r.status === 'fulfilled').map(r => r.value),
      failed: results.filter(r => r.status === 'rejected').map(r => r.reason)
    };
  } catch (error) {
    console.error('Error uploading multiple files:', error);
    throw error;
  }
}

/**
 * Delete multiple files
 */
export async function deleteMultipleFiles(publicIds, resourceType = 'image') {
  try {
    const results = await Promise.allSettled(
      publicIds.map(publicId => deleteFile(publicId, resourceType))
    );

    return {
      successful: results.filter(r => r.status === 'fulfilled').length,
      failed: results.filter(r => r.status === 'rejected').length
    };
  } catch (error) {
    console.error('Error deleting multiple files:', error);
    throw error;
  }
}

export default {
  uploadFile,
  uploadPDF,
  uploadImage,
  uploadVideo,
  uploadAudio,
  uploadVoiceNote,
  deleteFile,
  getFileUrl,
  getImageThumbnail,
  getVideoThumbnail,
  getVideoStreamUrl,
  validateFileType,
  validateFileSize,
  generateImageTransformations,
  generateVideoTransformations,
  uploadMultipleFiles,
  deleteMultipleFiles
};

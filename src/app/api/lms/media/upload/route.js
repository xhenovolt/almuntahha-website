// src/app/api/lms/media/upload/route.js
// LMS Media Upload endpoint (for tracking Cloudinary uploads)

import { getCurrentUser, trackMediaUpload, recordVoiceNote } from '@/lib/supabase-client.js';

// POST /api/lms/media/upload
// Track media that has been uploaded to Cloudinary
export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      fileName,
      fileType,
      fileSizeBytes,
      mimeType,
      cloudinaryPublicId,
      cloudinaryUrl,
      duration,
      width,
      height,
      tags,
      lessonId,
      bookId,
      isPublic = false,
      isVoiceNote = false,
      voiceNoteLessonId
    } = body;

    if (!fileName || !fileType || !cloudinaryPublicId || !cloudinaryUrl) {
      return Response.json({
        error: 'Missing required fields: fileName, fileType, cloudinaryPublicId, cloudinaryUrl'
      }, { status: 400 });
    }

    // If it's a voice note, use specialized endpoint
    if (isVoiceNote) {
      const data = await recordVoiceNote({
        learner_id: user.id,
        lesson_id: voiceNoteLessonId || null,
        media_url: cloudinaryUrl,
        cloudinary_public_id: cloudinaryPublicId,
        file_size_bytes: fileSizeBytes,
        duration_seconds: duration
      });

      return Response.json({ success: true, data }, { status: 201 });
    }

    // Regular media file
    const data = await trackMediaUpload({
      uploaded_by_user_id: user.id,
      file_name: fileName,
      file_type: fileType,
      file_size_bytes: fileSizeBytes || null,
      mime_type: mimeType || null,
      cloudinary_public_id: cloudinaryPublicId,
      cloudinary_url: cloudinaryUrl,
      duration_seconds: duration || null,
      width: width || null,
      height: height || null,
      tags: tags || [],
      lesson_id: lessonId || null,
      book_id: bookId || null,
      is_public: isPublic
    });

    return Response.json({ success: true, data }, { status: 201 });
  } catch (error) {
    console.error('Error tracking media upload:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}

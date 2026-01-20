import sql from '@/lib/db';

export async function GET() {
  try {
    const media = await sql`
      SELECT id, url, alt_text_en, alt_text_ar, file_type, file_size, created_at
      FROM media
      WHERE status = 'active'
      AND deleted_at IS NULL
      ORDER BY created_at DESC
    `;

    return Response.json(media);
  } catch (error) {
    console.error('API Error:', error);
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

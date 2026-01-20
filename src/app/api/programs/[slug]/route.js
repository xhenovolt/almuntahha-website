import sql from '@/lib/db';

export async function GET(request, { params }) {
  try {
    const { slug } = params;

    const programs = await sql`
      SELECT * FROM cms_content
      WHERE slug = ${slug}
      AND type = 'post'
      AND status = 'published'
      AND deleted_at IS NULL
      LIMIT 1
    `;

    if (!programs || programs.length === 0) {
      return Response.json(
        { error: 'Program not found' },
        { status: 404 }
      );
    }

    return Response.json(programs[0]);
  } catch (error) {
    console.error('API Error:', error);
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

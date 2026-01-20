import sql from '@/lib/db';

export async function GET(request, { params }) {
  try {
    const { slug } = params;

    const page = await sql`
      SELECT * FROM cms_content
      WHERE slug = ${slug}
      AND type = 'page'
      AND status = 'published'
      AND deleted_at IS NULL
      LIMIT 1
    `;

    if (page.length === 0) {
      return Response.json(
        { error: 'Page not found' },
        { status: 404 }
      );
    }

    return Response.json(page[0]);
  } catch (error) {
    console.error('API Error:', error);
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

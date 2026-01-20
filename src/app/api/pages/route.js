import sql from '@/lib/db';
import { mockPages } from '@/lib/mockData';

export async function GET() {
  try {
    const pages = await sql`
      SELECT * FROM cms_content
      WHERE type = 'page'
      AND status = 'published'
      AND deleted_at IS NULL
      ORDER BY created_at DESC
    `;

    return Response.json(pages);
  } catch (error) {
    console.error('API Error fetching pages from database:', error.message);
    console.log('Using fallback mock data for pages');
    
    // Return fallback mock data
    return Response.json(mockPages);
  }
}

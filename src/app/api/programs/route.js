import sql from '@/lib/db';
import { mockPrograms } from '@/lib/mockData';

export async function GET() {
  try {
    const programs = await sql`
      SELECT * FROM cms_content
      WHERE type = 'post'
      AND status = 'published'
      AND deleted_at IS NULL
      ORDER BY created_at DESC
    `;

    return Response.json(programs);
  } catch (error) {
    console.error('API Error fetching programs from database:', error.message);
    console.log('Using fallback mock data for programs');
    
    // Return fallback mock data
    return Response.json(mockPrograms);
  }
}

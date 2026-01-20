/**
 * /api/cms/pages
 * GET - List all CMS pages (public)
 * POST - Create new page (admin/editor only)
 */

import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { userHasPermission } from '@/lib/rbac';
import { logAuditAction } from '@/lib/rbac';

// GET - List pages
async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'published';
    const limit = Math.min(parseInt(searchParams.get('limit')) || 50, 100);
    const offset = parseInt(searchParams.get('offset')) || 0;
    
    let query = `
      SELECT id, title, slug, description, featured_image_url,
             status, view_count, published_at, created_at
      FROM cms_pages
      WHERE deleted_at IS NULL
    `;
    const params = [];
    
    if (status !== 'all') {
      query += ` AND status = $${params.length + 1}`;
      params.push(status);
    }
    
    query += ` ORDER BY published_at DESC NULLS LAST LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);
    
    const result = await db.query(query, params, { name: 'listPages' });
    
    // Get total count
    let countQuery = 'SELECT COUNT(*) as count FROM cms_pages WHERE deleted_at IS NULL';
    const countParams = [];
    
    if (status !== 'all') {
      countQuery += ` AND status = $${countParams.length + 1}`;
      countParams.push(status);
    }
    
    const countResult = await db.query(countQuery, countParams, { name: 'countPages' });
    
    return NextResponse.json({
      success: true,
      pages: result.rows,
      total: parseInt(countResult.rows[0].count),
      limit,
      offset
    });
    
  } catch (error) {
    console.error('Error listing pages:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create page
async function POST(request) {
  try {
    const userId = request.headers.get('x-user-id');
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Check permission
    const hasPermission = await userHasPermission(parseInt(userId), 'manage_cms');
    
    if (!hasPermission) {
      await logAuditAction(parseInt(userId), 'PERMISSION_DENIED', 'cms_pages', null,
        { action: 'create_page' },
        request.headers.get('x-forwarded-for') || 'unknown'
      );
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    const {
      title,
      slug,
      description,
      content,
      metaDescription,
      metaKeywords,
      seoTitle,
      featuredImageUrl,
      status = 'draft'
    } = body;
    
    // Validate input
    if (!title || !slug) {
      return NextResponse.json(
        { error: 'Title and slug are required' },
        { status: 400 }
      );
    }
    
    // Check if slug already exists
    const existsResult = await db.query(
      `SELECT id FROM cms_pages WHERE slug = $1 AND deleted_at IS NULL`,
      [slug],
      { name: 'checkSlugExists' }
    );
    
    if (existsResult.rows.length > 0) {
      return NextResponse.json(
        { error: 'Slug already exists' },
        { status: 409 }
      );
    }
    
    // Create page
    const result = await db.query(
      `INSERT INTO cms_pages (
        title, slug, description, meta_description, meta_keywords, seo_title,
        featured_image_url, status, created_by, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
       RETURNING id, title, slug, description, status, created_at`,
      [
        title,
        slug,
        description,
        metaDescription,
        metaKeywords,
        seoTitle,
        featuredImageUrl,
        status,
        parseInt(userId)
      ],
      { name: 'createPage' }
    );
    
    const page = result.rows[0];
    
    // If content sections provided, create them
    if (content && Array.isArray(content)) {
      for (let i = 0; i < content.length; i++) {
        const section = content[i];
        await db.query(
          `INSERT INTO cms_sections (page_id, section_type, position, content, created_at, updated_at)
           VALUES ($1, $2, $3, $4, NOW(), NOW())`,
          [page.id, section.type, i + 1, JSON.stringify(section.data)],
          { name: 'createSection' }
        );
      }
    }
    
    // Log action
    await logAuditAction(parseInt(userId), 'CREATE', 'cms_pages', page.id,
      { title, slug, status },
      request.headers.get('x-forwarded-for') || 'unknown'
    );
    
    return NextResponse.json({
      success: true,
      page,
      message: 'Page created successfully'
    }, { status: 201 });
    
  } catch (error) {
    console.error('Error creating page:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export { GET, POST };

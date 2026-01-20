/**
 * /api/cms/pages/[id]
 * GET - Get single page
 * PUT - Update page
 * DELETE - Soft delete page
 */

import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { userHasPermission } from '@/lib/rbac';
import { logAuditAction } from '@/lib/rbac';

// GET - Single page
async function GET(request, { params }) {
  try {
    const pageId = parseInt(params.id);
    
    if (isNaN(pageId)) {
      return NextResponse.json(
        { error: 'Invalid page ID' },
        { status: 400 }
      );
    }
    
    // Get page
    const pageResult = await db.query(
      `SELECT id, title, slug, description, meta_description, meta_keywords, seo_title,
              featured_image_url, status, view_count, published_at, created_at, updated_at
       FROM cms_pages
       WHERE id = $1 AND deleted_at IS NULL`,
      [pageId],
      { name: 'getPage' }
    );
    
    if (pageResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Page not found' },
        { status: 404 }
      );
    }
    
    const page = pageResult.rows[0];
    
    // Get sections
    const sectionsResult = await db.query(
      `SELECT id, section_type, position, content
       FROM cms_sections
       WHERE page_id = $1
       ORDER BY position ASC`,
      [pageId],
      { name: 'getPageSections' }
    );
    
    // Increment view count
    await db.query(
      `UPDATE cms_pages SET view_count = view_count + 1 WHERE id = $1`,
      [pageId],
      { name: 'incrementViewCount' }
    );
    
    return NextResponse.json({
      success: true,
      page: {
        ...page,
        sections: sectionsResult.rows
      }
    });
    
  } catch (error) {
    console.error('Error fetching page:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT - Update page
async function PUT(request, { params }) {
  try {
    const userId = request.headers.get('x-user-id');
    const pageId = parseInt(params.id);
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    if (isNaN(pageId)) {
      return NextResponse.json(
        { error: 'Invalid page ID' },
        { status: 400 }
      );
    }
    
    // Check permission
    const hasPermission = await checkPermission(parseInt(userId), 'manage_cms');
    
    if (!hasPermission) {
      await logAuditAction(parseInt(userId), 'PERMISSION_DENIED', 'cms_pages', pageId,
        { action: 'update_page' },
        request.headers.get('x-forwarded-for') || 'unknown'
      );
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    const { title, description, content, status, metaDescription, seoTitle, featuredImageUrl } = body;
    
    // Get existing page
    const pageResult = await db.query(
      `SELECT id FROM cms_pages WHERE id = $1 AND deleted_at IS NULL`,
      [pageId],
      { name: 'checkPageExists' }
    );
    
    if (pageResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Page not found' },
        { status: 404 }
      );
    }
    
    // Update page
    const updateResult = await db.query(
      `UPDATE cms_pages SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        meta_description = COALESCE($3, meta_description),
        seo_title = COALESCE($4, seo_title),
        featured_image_url = COALESCE($5, featured_image_url),
        status = COALESCE($6, status),
        updated_at = NOW()
       WHERE id = $7
       RETURNING id, title, slug, status, updated_at`,
      [title, description, metaDescription, seoTitle, featuredImageUrl, status, pageId],
      { name: 'updatePage' }
    );
    
    const updatedPage = updateResult.rows[0];
    
    // Update sections if provided
    if (content && Array.isArray(content)) {
      // Delete old sections
      await db.query(
        `DELETE FROM cms_sections WHERE page_id = $1`,
        [pageId],
        { name: 'deleteOldSections' }
      );
      
      // Create new sections
      for (let i = 0; i < content.length; i++) {
        const section = content[i];
        await db.query(
          `INSERT INTO cms_sections (page_id, section_type, position, content, created_at, updated_at)
           VALUES ($1, $2, $3, $4, NOW(), NOW())`,
          [pageId, section.type, i + 1, JSON.stringify(section.data)],
          { name: 'createUpdatedSection' }
        );
      }
    }
    
    // Log action
    await logAuditAction(parseInt(userId), 'UPDATE', 'cms_pages', pageId,
      { title, status },
      request.headers.get('x-forwarded-for') || 'unknown'
    );
    
    return NextResponse.json({
      success: true,
      page: updatedPage,
      message: 'Page updated successfully'
    });
    
  } catch (error) {
    console.error('Error updating page:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Soft delete page
async function DELETE(request, { params }) {
  try {
    const userId = request.headers.get('x-user-id');
    const pageId = parseInt(params.id);
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    if (isNaN(pageId)) {
      return NextResponse.json(
        { error: 'Invalid page ID' },
        { status: 400 }
      );
    }
    
    // Check permission
    const hasPermission = await checkPermission(parseInt(userId), 'manage_cms');
    
    if (!hasPermission) {
      await logAuditAction(parseInt(userId), 'PERMISSION_DENIED', 'cms_pages', pageId,
        { action: 'delete_page' },
        request.headers.get('x-forwarded-for') || 'unknown'
      );
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }
    
    // Soft delete
    const result = await db.query(
      `UPDATE cms_pages SET deleted_at = NOW() WHERE id = $1 RETURNING id`,
      [pageId],
      { name: 'deletePage' }
    );
    
    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Page not found' },
        { status: 404 }
      );
    }
    
    // Log action
    await logAuditAction(parseInt(userId), 'DELETE', 'cms_pages', pageId,
      { method: 'soft_delete' },
      request.headers.get('x-forwarded-for') || 'unknown'
    );
    
    return NextResponse.json({
      success: true,
      message: 'Page deleted successfully'
    });
    
  } catch (error) {
    console.error('Error deleting page:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export { GET, PUT, DELETE };

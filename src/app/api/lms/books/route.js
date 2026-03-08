/**
 * Books API Route
 * Library management for downloadable materials
 */

import { NextResponse } from 'next/server';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabaseAdmin } from '@/lib/supabase-client';

/**
 * GET /api/lms/books?published=true&category=XXX&limit=20&offset=0
 * Fetch books from library
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const published = searchParams.get('published') === 'true';
    const category = searchParams.get('category');
    const limit = parseInt(searchParams.get('limit')) || 20;
    const offset = parseInt(searchParams.get('offset')) || 0;
    const author = searchParams.get('author');
    const search = searchParams.get('search');

    let query = supabaseAdmin
      .from('books')
      .select('*', { count: 'exact' });

    // Filter by publish status (default: only published)
    if (published === true) {
      query = query.eq('is_published', true);
    }

    if (category) {
      query = query.eq('category_id', category);
    }

    if (author) {
      query = query.ilike('author_name', `%${author}%`);
    }

    if (search) {
      query = query.or(`title_en.ilike.%${search}%,title_ar.ilike.%${search}%,description_en.ilike.%${search}%`);
    }

    const { data: books, error, count } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      books,
      count,
      limit,
      offset
    });
  } catch (error) {
    console.error('GET /api/lms/books error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/lms/books
 * Upload/create a new book (teacher/admin only)
 */
export async function POST(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      titleEn,
      titleAr,
      descriptionEn,
      descriptionAr,
      authorName,
      isbn,
      pdfUrl,
      coverImageUrl,
      categoryId,
      isPublished = false
    } = body;

    if (!titleEn || !authorName) {
      return NextResponse.json(
        { error: 'titleEn and authorName are required' },
        { status: 400 }
      );
    }

    // Get user role
    const { data: userRole } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    const isTeacher = ['instructor', 'admin', 'super_admin'].includes(userRole?.role);

    if (!isTeacher) {
      return NextResponse.json(
        { error: 'Only teachers can upload books' },
        { status: 403 }
      );
    }

    // Create book
    const { data: book, error } = await supabaseAdmin
      .from('books')
      .insert({
        title_en: titleEn,
        title_ar: titleAr,
        description_en: descriptionEn,
        description_ar: descriptionAr,
        author_name: authorName,
        isbn,
        pdf_url: pdfUrl,
        cover_image_url: coverImageUrl,
        category_id: categoryId,
        uploaded_by: user.id,
        is_published: isPublished,
        download_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: 'Book created successfully',
      book
    }, { status: 201 });
  } catch (error) {
    console.error('POST /api/lms/books error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/lms/books?bookId=XXX
 * Update a book
 */
export async function PUT(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const bookId = searchParams.get('bookId');

    if (!bookId) {
      return NextResponse.json(
        { error: 'bookId is required' },
        { status: 400 }
      );
    }

    const body = await request.json();

    // Verify book ownership
    const { data: book } = await supabaseAdmin
      .from('books')
      .select('id, uploaded_by')
      .eq('id', bookId)
      .single();

    if (!book) {
      return NextResponse.json(
        { error: 'Book not found' },
        { status: 404 }
      );
    }

    // Get user role
    const { data: userRole } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    const isAdmin = ['admin', 'super_admin'].includes(userRole?.role);
    const isUploader = book.uploaded_by === user.id;

    if (!isAdmin && !isUploader) {
      return NextResponse.json(
        { error: 'You can only update your own books' },
        { status: 403 }
      );
    }

    // Update book
    const { data: updated, error } = await supabaseAdmin
      .from('books')
      .update({
        ...body,
        updated_at: new Date().toISOString()
      })
      .eq('id', bookId)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: 'Book updated successfully',
      book: updated
    });
  } catch (error) {
    console.error('PUT /api/lms/books error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/lms/books?bookId=XXX
 * Delete a book
 */
export async function DELETE(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const bookId = searchParams.get('bookId');

    if (!bookId) {
      return NextResponse.json(
        { error: 'bookId is required' },
        { status: 400 }
      );
    }

    // Verify book ownership
    const { data: book } = await supabaseAdmin
      .from('books')
      .select('id, uploaded_by')
      .eq('id', bookId)
      .single();

    if (!book) {
      return NextResponse.json(
        { error: 'Book not found' },
        { status: 404 }
      );
    }

    // Get user role
    const { data: userRole } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    const isAdmin = ['admin', 'super_admin'].includes(userRole?.role);
    const isUploader = book.uploaded_by === user.id;

    if (!isAdmin && !isUploader) {
      return NextResponse.json(
        { error: 'You can only delete your own books' },
        { status: 403 }
      );
    }

    // Delete book
    const { error } = await supabaseAdmin
      .from('books')
      .delete()
      .eq('id', bookId);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: 'Book deleted successfully'
    });
  } catch (error) {
    console.error('DELETE /api/lms/books error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

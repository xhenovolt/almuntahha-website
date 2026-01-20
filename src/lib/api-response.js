/**
 * API RESPONSE & ERROR HANDLING UTILITIES
 * Standardized responses across all API routes
 */

import { NextResponse } from 'next/server';

/**
 * Success response
 */
export function successResponse(data, message = 'Success', status = 200) {
  return NextResponse.json(
    {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString()
    },
    { status }
  );
}

/**
 * Error response
 */
export function errorResponse(message, status = 400, details = null) {
  return NextResponse.json(
    {
      success: false,
      message,
      details,
      timestamp: new Date().toISOString()
    },
    { status }
  );
}

/**
 * Unauthorized response
 */
export function unauthorizedResponse(message = 'Unauthorized') {
  return errorResponse(message, 401);
}

/**
 * Forbidden response
 */
export function forbiddenResponse(message = 'Forbidden') {
  return errorResponse(message, 403);
}

/**
 * Not found response
 */
export function notFoundResponse(message = 'Not Found') {
  return errorResponse(message, 404);
}

/**
 * Validation error response
 */
export function validationErrorResponse(errors) {
  return errorResponse(
    'Validation failed',
    400,
    { errors }
  );
}

/**
 * Rate limit response
 */
export function rateLimitResponse(retryAfter = 60) {
  return NextResponse.json(
    {
      success: false,
      message: 'Too many requests',
      retryAfter,
      timestamp: new Date().toISOString()
    },
    {
      status: 429,
      headers: {
        'Retry-After': retryAfter.toString()
      }
    }
  );
}

/**
 * Server error response
 */
export function serverErrorResponse(message = 'Internal Server Error') {
  return errorResponse(message, 500);
}

/**
 * Paginated response
 */
export function paginatedResponse(data, page, limit, total, message = 'Success') {
  const totalPages = Math.ceil(total / limit);
  
  return NextResponse.json(
    {
      success: true,
      message,
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages
      },
      timestamp: new Date().toISOString()
    },
    { status: 200 }
  );
}

/**
 * List response with metadata
 */
export function listResponse(items, count, message = 'Success') {
  return NextResponse.json(
    {
      success: true,
      message,
      data: items,
      count,
      timestamp: new Date().toISOString()
    },
    { status: 200 }
  );
}

/**
 * Created response (POST)
 */
export function createdResponse(data, message = 'Created successfully') {
  return successResponse(data, message, 201);
}

/**
 * Updated response (PUT/PATCH)
 */
export function updatedResponse(data, message = 'Updated successfully') {
  return successResponse(data, message, 200);
}

/**
 * Deleted response (DELETE)
 */
export function deletedResponse(message = 'Deleted successfully') {
  return successResponse(null, message, 200);
}

/**
 * Wrap async API handler with error handling
 * Usage: export const POST = asyncHandler(async (req) => {...})
 */
export function asyncHandler(fn) {
  return async (req, res) => {
    try {
      return await fn(req, res);
    } catch (error) {
      console.error('API error:', error);
      
      // Handle specific error types
      if (error.name === 'ValidationError') {
        return validationErrorResponse(error.message);
      }
      
      if (error.name === 'UnauthorizedError') {
        return unauthorizedResponse(error.message);
      }
      
      if (error.name === 'ForbiddenError') {
        return forbiddenResponse(error.message);
      }
      
      if (error.name === 'NotFoundError') {
        return notFoundResponse(error.message);
      }
      
      // Default to server error
      return serverErrorResponse(
        process.env.NODE_ENV === 'development' 
          ? error.message 
          : 'Internal Server Error'
      );
    }
  };
}

/**
 * Custom error classes
 */
export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class UnauthorizedError extends Error {
  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends Error {
  constructor(message = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends Error {
  constructor(message = 'Not Found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

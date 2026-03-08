/**
 * GET /api/health
 * Health check endpoint for database connectivity
 */

import { NextResponse } from 'next/server';
import sql from '@/lib/db.js';

export async function GET(request) {
  try {
    // Test database connection with timeout
    const result = await Promise.race([
      sql`SELECT NOW() as timestamp`,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Database health check timeout')), 5000)
      )
    ]);

    return NextResponse.json(
      {
        status: 'ok',
        database: 'connected',
        timestamp: result[0]?.timestamp || new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Health check failed:', error);
    return NextResponse.json(
      {
        status: 'error',
        database: 'disconnected',
        error: error.message,
      },
      { status: 503 }
    );
  }
}

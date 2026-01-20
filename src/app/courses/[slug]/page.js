/**
 * Dynamic Course Detail Page
 * Shows full course information with syllabus and enrollment
 */

import { notFound, redirect } from 'next/navigation';
import CourseDetailClient from './CourseDetailClient';
import ErrorPage from '@/components/ErrorPage';

// Revalidate every hour
export const revalidate = 3600;

export async function generateMetadata({ params }) {
  try {
    const resolvedParams = await params;
    
    if (!resolvedParams.slug || typeof resolvedParams.slug !== 'string') {
      return { title: 'Course | Al-Muntahha' };
    }

    const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
    const res = await fetch(
      `${baseUrl}/api/courses/${resolvedParams.slug}`,
      { next: { revalidate: 3600 } }
    );

    if (!res.ok) return { title: 'Course | Al-Muntahha' };

    const data = await res.json();
    const course = data.data;

    return {
      title: `${course.title_en} | Al-Muntahha`,
      description: course.short_description_en,
      openGraph: {
        title: course.title_en,
        description: course.short_description_en,
        images: [course.featured_image_url || '/og-image.jpg']
      }
    };
  } catch {
    return { title: 'Course | Al-Muntahha' };
  }
}

export default async function CourseDetailPage({ params }) {
  try {
    const resolvedParams = await params;
    const { slug } = resolvedParams;

    // Validate slug
    if (!slug || typeof slug !== 'string') {
      return <ErrorPage statusCode={400} />;
    }

    const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
    const res = await fetch(
      `${baseUrl}/api/courses/${slug}`,
      { next: { revalidate: 3600 } }
    );

    // Handle different response statuses
    if (!res.ok) {
      if (res.status === 404) {
        notFound();
      } else if (res.status === 403) {
        // Course is not published yet
        return <ErrorPage statusCode={403} />;
      } else if (res.status === 400) {
        return <ErrorPage statusCode={400} />;
      } else {
        return <ErrorPage statusCode={500} />;
      }
    }

    const data = await res.json();
    const course = data.data;

    if (!course) {
      notFound();
    }

    return <CourseDetailClient course={course} />;
  } catch (error) {
    console.error('Error loading course:', error);
    
    // Check if it's a network/timeout error
    if (error.message?.includes('timeout') || error.code === 'ETIMEDOUT') {
      return <ErrorPage statusCode={503} />;
    }
    
    return <ErrorPage statusCode={500} />;
  }
}

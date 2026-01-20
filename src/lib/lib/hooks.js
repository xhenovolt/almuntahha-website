'use client';

import { useState, useEffect } from 'react';

/**
 * Custom hook to fetch pages from database
 */
export function useFetchPages() {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchPages() {
      try {
        const response = await fetch('/api/pages');
        if (!response.ok) throw new Error('Failed to fetch pages');
        const data = await response.json();
        setPages(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchPages();
  }, []);

  return { pages, loading, error };
}

/**
 * Custom hook to fetch page by slug
 */
export function useFetchPageBySlug(slug) {
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slug) return;

    async function fetchPage() {
      try {
        const response = await fetch(`/api/pages/${slug}`);
        if (!response.ok) throw new Error('Page not found');
        const data = await response.json();
        setPage(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchPage();
  }, [slug]);

  return { page, loading, error };
}

/**
 * Custom hook to fetch programs
 */
export function useFetchPrograms() {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchPrograms() {
      try {
        const response = await fetch('/api/programs');
        if (!response.ok) throw new Error('Failed to fetch programs');
        const data = await response.json();
        setPrograms(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchPrograms();
  }, []);

  return { programs, loading, error };
}

/**
 * Custom hook to fetch program by slug
 */
export function useFetchProgramBySlug(slug) {
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slug) return;

    async function fetchProgram() {
      try {
        const response = await fetch(`/api/programs/${slug}`);
        if (!response.ok) throw new Error('Program not found');
        const data = await response.json();
        setProgram(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchProgram();
  }, [slug]);

  return { program, loading, error };
}

/**
 * Custom hook to fetch courses
 */
export function useFetchCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchCourses() {
      try {
        const response = await fetch('/api/courses');
        if (!response.ok) throw new Error('Failed to fetch courses');
        const data = await response.json();
        setCourses(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchCourses();
  }, []);

  return { courses, loading, error };
}

/**
 * Custom hook to fetch course by slug
 */
export function useFetchCourseBySlug(slug) {
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slug) return;

    async function fetchCourse() {
      try {
        const response = await fetch(`/api/courses/${slug}`);
        if (!response.ok) throw new Error('Course not found');
        const data = await response.json();
        setCourse(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchCourse();
  }, [slug]);

  return { course, loading, error };
}

/**
 * Custom hook to fetch organization info
 */
export function useFetchOrgInfo() {
  const [orgInfo, setOrgInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchOrgInfo() {
      try {
        const response = await fetch('/api/org-info');
        if (!response.ok) throw new Error('Failed to fetch org info');
        const data = await response.json();
        setOrgInfo(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchOrgInfo();
  }, []);

  return { orgInfo, loading, error };
}

/**
 * Custom hook to fetch media
 */
export function useFetchMedia() {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchMedia() {
      try {
        const response = await fetch('/api/media');
        if (!response.ok) throw new Error('Failed to fetch media');
        const data = await response.json();
        setMedia(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchMedia();
  }, []);

  return { media, loading, error };
}

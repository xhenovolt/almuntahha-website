/**
 * MULTI-USER SESSION MANAGER
 * Allows multiple users to be logged in on the same device
 * Each user gets their own session token
 * 
 * Usage:
 * - addSession(userId, sessionData) - Add new session to list
 * - getSessions() - Get all active sessions
 * - switchSession(sessionId) - Switch to different user
 * - getCurrentSession() - Get current active session
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Get all active sessions from localStorage
 */
export function getAllSessions() {
  if (typeof window === 'undefined') return [];
  
  try {
    const sessions = localStorage.getItem('user_sessions');
    return sessions ? JSON.parse(sessions) : [];
  } catch {
    return [];
  }
}

/**
 * Get current active session ID
 */
export function getCurrentSessionId() {
  if (typeof window === 'undefined') return null;
  
  try {
    return localStorage.getItem('current_session_id');
  } catch {
    return null;
  }
}

/**
 * Get current session data
 */
export function getCurrentSession() {
  const sessionId = getCurrentSessionId();
  if (!sessionId) return null;
  
  const sessions = getAllSessions();
  return sessions.find(s => s.sessionId === sessionId);
}

/**
 * Add session to multi-user list
 */
export function addSession(sessionData) {
  if (typeof window === 'undefined') return;
  
  try {
    const sessions = getAllSessions();
    
    // Remove if already exists
    const filtered = sessions.filter(s => s.sessionId !== sessionData.sessionId);
    
    // Add new session
    const updated = [...filtered, {
      sessionId: sessionData.sessionId,
      userId: sessionData.userId,
      email: sessionData.email,
      fullName: sessionData.fullName,
      avatarUrl: sessionData.avatarUrl,
      roles: sessionData.roles,
      addedAt: new Date().toISOString(),
    }];
    
    localStorage.setItem('user_sessions', JSON.stringify(updated));
    localStorage.setItem('current_session_id', sessionData.sessionId);
  } catch (err) {
    console.error('Error adding session:', err);
  }
}

/**
 * Switch to different session
 */
export function switchSession(sessionId) {
  if (typeof window === 'undefined') return false;
  
  try {
    const sessions = getAllSessions();
    const exists = sessions.some(s => s.sessionId === sessionId);
    
    if (exists) {
      localStorage.setItem('current_session_id', sessionId);
      // Set cookie for server-side validation
      document.cookie = `session_id=${sessionId}; path=/; SameSite=Strict; Secure`;
      return true;
    }
    return false;
  } catch (err) {
    console.error('Error switching session:', err);
    return false;
  }
}

/**
 * Remove session from list
 */
export function removeSession(sessionId) {
  if (typeof window === 'undefined') return;
  
  try {
    const sessions = getAllSessions();
    const filtered = sessions.filter(s => s.sessionId !== sessionId);
    
    localStorage.setItem('user_sessions', JSON.stringify(filtered));
    
    // If current session removed, switch to another
    if (getCurrentSessionId() === sessionId) {
      if (filtered.length > 0) {
        switchSession(filtered[0].sessionId);
      } else {
        localStorage.removeItem('current_session_id');
      }
    }
  } catch (err) {
    console.error('Error removing session:', err);
  }
}

/**
 * React hook to manage current session
 */
export function useCurrentSession() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const current = getCurrentSession();
    setSession(current);
    setLoading(false);
  }, []);
  
  return { session, loading };
}

/**
 * React hook to get all sessions
 */
export function useSessions() {
  const [sessions, setSessions] = useState([]);
  
  useEffect(() => {
    setSessions(getAllSessions());
  }, []);
  
  return sessions;
}

/**
 * Logout current session
 */
export async function logout() {
  const sessionId = getCurrentSessionId();
  
  if (sessionId) {
    // Call logout API
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
    } catch (err) {
      console.error('Error logging out:', err);
    }
    
    // Remove from sessions
    removeSession(sessionId);
  }
}

/**
 * Logout all sessions
 */
export async function logoutAll() {
  const sessions = getAllSessions();
  
  // Call logout for each
  for (const session of sessions) {
    try {
      switchSession(session.sessionId);
      await logout();
    } catch (err) {
      console.error('Error logging out session:', err);
    }
  }
}

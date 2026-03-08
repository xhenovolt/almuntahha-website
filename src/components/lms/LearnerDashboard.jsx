// src/components/lms/LearnerDashboard.jsx
// Learner Dashboard for Al-Muntahha LMS

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { getCurrentUser, getLearnerProfile, getLearnerAnalytics } from '@/lib/supabase-client.js';

export default function LearnerDashboard() {
  const [activeTab, setActiveTab] = useState('lessons');
  const [user, setUser] = useState(null);
  const [learnerProfile, setLearnerProfile] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLearnerData();
  }, []);

  const fetchLearnerData = async () => {
    try {
      setLoading(true);
      const currentUser = await getCurrentUser();
      setUser(currentUser);

      if (currentUser?.id) {
        const profile = await getLearnerProfile(currentUser.id);
        setLearnerProfile(profile);

        const analyticsData = await getLearnerAnalytics(profile?.id);
        setAnalytics(analyticsData);
      }
    } catch (error) {
      console.error('Error fetching learner data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-3xl font-bold text-gray-900">My Learning Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">
            Welcome back{user ? `, ${user.first_name}` : ''}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8" aria-label="Tabs">
            {[
              { id: 'lessons', label: 'My Lessons' },
              { id: 'progress', label: 'Progress' },
              { id: 'assignments', label: 'Assignments' },
              { id: 'analytics', label: 'My Analytics' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'lessons' && <LessonsTab />}
        {activeTab === 'progress' && <ProgressTab profile={learnerProfile} loading={loading} />}
        {activeTab === 'assignments' && <AssignmentsTab />}
        {activeTab === 'analytics' && <AnalyticsTab analytics={analytics} loading={loading} />}
      </div>
    </div>
  );
}

// Lessons Tab
function LessonsTab() {
  const [lessons, setLessons] = useState([]);
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLessons();
  }, []);

  const fetchLessons = async () => {
    try {
      const response = await fetch('/api/lms/lessons');
      const data = await response.json();
      if (data.success) {
        setLessons(data.data);
      }
    } catch (error) {
      console.error('Error fetching lessons:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading lessons...</div>;
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-8">My Assigned Lessons</h2>
      
      {lessons.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <p className="text-gray-500">No lessons assigned yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {lessons.map((lesson) => (
            <Link key={lesson.id} href={`/learner/lessons/${lesson.id}`}>
              <div className="bg-white rounded-lg shadow hover:shadow-lg transition p-6 cursor-pointer">
                <h3 className="text-lg font-bold text-gray-900">{lesson.title}</h3>
                <p className="text-sm text-gray-600 mt-2">{lesson.description}</p>
                
                <div className="mt-4 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">
                      Content: {lesson.content_type}
                    </span>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      lesson.progress?.[0]?.status === 'completed'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {lesson.progress?.[0]?.status || 'Not started'}
                    </span>
                  </div>
                </div>

                {lesson.has_assignment && (
                  <div className="mt-3 text-sm text-blue-600 font-medium">
                    📝 Assignment Available
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// Progress Tab
function ProgressTab({ profile, loading }) {
  if (loading) {
    return <div className="text-center py-8">Loading progress...</div>;
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-8">My Learning Progress</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-600 text-sm">Proficiency Level</p>
          <p className="text-3xl font-bold text-blue-600 mt-2">
            {profile?.proficiency_level || 'Beginner'}
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-600 text-sm">Class</p>
          <p className="text-xl font-bold text-gray-900 mt-2">
            {profile?.classes?.[0]?.class?.name || 'Not Enrolled'}
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-600 text-sm">Admission Date</p>
          <p className="text-xl font-bold text-gray-900 mt-2">
            {profile?.admission_date ? new Date(profile.admission_date).toLocaleDateString() : '--'}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Progress by Book</h3>
        <p className="text-gray-600">Progress visualization coming soon...</p>
      </div>
    </div>
  );
}

// Assignments Tab
function AssignmentsTab() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      const response = await fetch('/api/lms/assignments');
      const data = await response.json();
      if (data.success) {
        setAssignments(data.data);
      }
    } catch (error) {
      console.error('Error fetching assignments:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading assignments...</div>;
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-8">My Assignments</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <p className="text-gray-600 text-sm">Pending</p>
          <p className="text-3xl font-bold text-yellow-600 mt-2">
            {assignments.filter(a => !a.is_graded).length}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <p className="text-gray-600 text-sm">Graded</p>
          <p className="text-3xl font-bold text-green-600 mt-2">
            {assignments.filter(a => a.is_graded).length}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <p className="text-gray-600 text-sm">Avg Score</p>
          <p className="text-3xl font-bold text-blue-600 mt-2">
            {assignments.length > 0
              ? (assignments
                  .filter(a => a.is_graded && a.marks_obtained)
                  .reduce((sum, a) => sum + a.marks_obtained, 0) /
                  assignments.filter(a => a.is_graded).length
                ).toFixed(1)
              : '--'}
          </p>
        </div>
      </div>

      {assignments.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <p className="text-gray-500">No assignments assigned yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Lesson
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Score
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {assignments.map((assignment) => (
                <tr key={assignment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {assignment.lesson?.assignment_title || 'Assignment'}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      assignment.is_graded
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {assignment.is_graded ? 'Graded' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {assignment.marks_obtained ? `${assignment.marks_obtained}/${assignment.total_marks}` : '--'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Analytics Tab
function AnalyticsTab({ analytics, loading }) {
  if (loading) {
    return <div className="text-center py-8">Loading analytics...</div>;
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-8">My Learning Analytics</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {analytics && analytics.length > 0 ? (
          analytics.map((stat, index) => (
            <div key={index} className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900">{stat.book_title || 'Book'}</h3>
              <div className="mt-4 space-y-3">
                <div>
                  <p className="text-sm text-gray-600">Completion</p>
                  <div className="mt-1 w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{ width: `${stat.completion_percentage}%` }}
                    ></div>
                  </div>
                  <p className="text-sm font-medium text-gray-900 mt-1">{stat.completion_percentage.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Average Score</p>
                  <p className="text-2xl font-bold text-green-600">{stat.average_score?.toFixed(1) || '--'}</p>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-2 bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500">No analytics data available yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}

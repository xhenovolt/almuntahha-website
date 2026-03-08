// src/components/lms/TeacherDashboard.jsx
// Teacher Dashboard for Al-Muntahha LMS

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/supabase-client.js';

export default function TeacherDashboard() {
  const [activeTab, setActiveTab] = useState('classes');
  const [user, setUser] = useState(null);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTeacherData();
  }, []);

  const fetchTeacherData = async () => {
    try {
      setLoading(true);
      const currentUser = await getCurrentUser();
      setUser(currentUser);

      // Fetch teacher's classes
      const response = await fetch(`/api/lms/classes?role=teacher`);
      const data = await response.json();
      if (data.success) {
        setClasses(data.data);
      }
    } catch (error) {
      console.error('Error fetching teacher data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-3xl font-bold text-gray-900">Teacher Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">Welcome back{user ? `, ${user.first_name}` : ''}</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8" aria-label="Tabs">
            {[
              { id: 'classes', label: 'My Classes' },
              { id: 'lessons', label: 'Lessons' },
              { id: 'assignments', label: 'Assignments' },
              { id: 'progress', label: 'Learner Progress' },
              { id: 'analytics', label: 'Analytics' }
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
        {activeTab === 'classes' && <ClassesTab classes={classes} loading={loading} />}
        {activeTab === 'lessons' && <LessonsTab />}
        {activeTab === 'assignments' && <AssignmentsTab />}
        {activeTab === 'progress' && <ProgressTab />}
        {activeTab === 'analytics' && <AnalyticsTab />}
      </div>
    </div>
  );
}

// Classes Tab
function ClassesTab({ classes, loading }) {
  if (loading) {
    return <div className="text-center py-8">Loading classes...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900">My Classes</h2>
        <Link href="/teacher/classes/new" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          Create Class
        </Link>
      </div>

      {classes.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <p className="text-gray-500">You haven't created any classes yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classes.map((cls) => (
            <Link key={cls.id} href={`/teacher/classes/${cls.id}`}>
              <div className="bg-white rounded-lg shadow hover:shadow-lg transition p-6 cursor-pointer">
                <h3 className="text-lg font-bold text-gray-900">{cls.name}</h3>
                <p className="text-sm text-gray-600 mt-2">{cls.description}</p>
                <div className="mt-4 pt-4 border-t">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Level: {cls.level}</span>
                    <span>Students: {cls.enrollments?.[0]?.count || 0}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// Lessons Tab
function LessonsTab() {
  const [lessons, setLessons] = useState([]);

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Lessons</h2>
        <Link href="/teacher/lessons/new" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          Create Lesson
        </Link>
      </div>
      <p className="text-gray-600">Lessons management interface...</p>
    </div>
  );
}

// Assignments Tab
function AssignmentsTab() {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-8">Student Assignments</h2>
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-600">0</p>
            <p className="text-sm text-gray-600">Pending</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-yellow-600">0</p>
            <p className="text-sm text-gray-600">Submitted</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-600">0</p>
            <p className="text-sm text-gray-600">Graded</p>
          </div>
        </div>
        <p className="text-gray-600">Assignment management interface...</p>
      </div>
    </div>
  );
}

// Progress Tab
function ProgressTab() {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-8">Learner Progress</h2>
      <p className="text-gray-600">Learner progress tracking interface...</p>
    </div>
  );
}

// Analytics Tab
function AnalyticsTab() {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-8">Class Analytics</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Average Completion</h3>
          <div className="text-3xl font-bold text-blue-600">--</div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Average Score</h3>
          <div className="text-3xl font-bold text-green-600">--</div>
        </div>
      </div>
    </div>
  );
}

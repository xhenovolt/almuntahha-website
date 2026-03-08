// src/components/lms/AdminDashboard.jsx
// Admin Dashboard for Al-Muntahha LMS

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatDate } from '@/lib/utils.js';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({
    totalLearners: 0,
    totalTeachers: 0,
    totalClasses: 0,
    totalRevenue: 0,
    activeSubscriptions: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      // Fetch stats from API
      const response = await fetch('/api/lms/admin/stats');
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">Manage the LMS platform</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8" aria-label="Tabs">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'users', label: 'Users' },
              { id: 'classes', label: 'Classes' },
              { id: 'books', label: 'Books & Lessons' },
              { id: 'payments', label: 'Payments' },
              { id: 'settings', label: 'Settings' }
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
        {activeTab === 'overview' && (
          <OverviewTab stats={stats} loading={loading} />
        )}
        {activeTab === 'users' && (
          <UsersTab />
        )}
        {activeTab === 'classes' && (
          <ClassesTab />
        )}
        {activeTab === 'books' && (
          <BooksTab />
        )}
        {activeTab === 'payments' && (
          <PaymentsTab />
        )}
        {activeTab === 'settings' && (
          <SettingsTab />
        )}
      </div>
    </div>
  );
}

// Overview Tab Component
function OverviewTab({ stats, loading }) {
  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  const statCards = [
    {
      title: 'Total Learners',
      value: stats.totalLearners,
      icon: '👨‍🎓',
      color: 'bg-blue-50'
    },
    {
      title: 'Total Teachers',
      value: stats.totalTeachers,
      icon: '👨‍🏫',
      color: 'bg-green-50'
    },
    {
      title: 'Active Classes',
      value: stats.totalClasses,
      icon: '📚',
      color: 'bg-purple-50'
    },
    {
      title: 'Revenue (UGX)',
      value: stats.totalRevenue.toLocaleString(),
      icon: '💰',
      color: 'bg-yellow-50'
    },
    {
      title: 'Active Subscriptions',
      value: stats.activeSubscriptions,
      icon: '✓',
      color: 'bg-pink-50'
    }
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-8">Platform Overview</h2>
      
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {statCards.map((stat, index) => (
          <div key={index} className={`${stat.color} rounded-lg p-6`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">{stat.value}</p>
              </div>
              <span className="text-3xl">{stat.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link href="/admin/users/new" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
            Add New User
          </Link>
          <Link href="/admin/classes/new" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
            Create Class
          </Link>
          <Link href="/admin/books/new" className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700">
            Add Book
          </Link>
        </div>
      </div>
    </div>
  );
}

// Users Tab Component
function UsersTab() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/lms/admin/users');
      const data = await response.json();
      if (data.success) {
        setUsers(data.data);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900">User Management</h2>
        <Link href="/admin/users/new" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          Add User
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-8">Loading users...</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {user.first_name} {user.last_name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{user.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {user.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <Link href={`/admin/users/${user.id}`} className="text-blue-600 hover:text-blue-900">
                      Edit
                    </Link>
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

// Classes Tab Component
function ClassesTab() {
  const [classes, setClasses] = useState([]);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-8">Classes Management</h2>
      <p className="text-gray-600">Class management interface coming soon...</p>
    </div>
  );
}

// Books Tab Component
function BooksTab() {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-8">Books & Lessons</h2>
      <p className="text-gray-600">Books and lessons management coming soon...</p>
    </div>
  );
}

// Payments Tab Component
function PaymentsTab() {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-8">Payment Management</h2>
      <p className="text-gray-600">Payment tracking and management coming soon...</p>
    </div>
  );
}

// Settings Tab Component
function SettingsTab() {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-8">System Settings</h2>
      <p className="text-gray-600">System settings management coming soon...</p>
    </div>
  );
}

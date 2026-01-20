'use client';

import { useFetchPrograms } from '@/lib/hooks';
import ProgramCard from '@/components/ProgramCard';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function ProgramsPage() {
  const { programs, loading, error } = useFetchPrograms();

  return (
    <div className="w-full">
      {/* Page Header */}
      <div className="bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 text-white py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">Our Programs</h1>
            <p className="text-xl text-gray-300 max-w-2xl">
              Supporting communities and strengthening Islamic values through various impactful initiatives.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Programs Grid */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto">
          {error && (
            <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 text-red-800 dark:text-red-100 px-4 py-3 rounded-lg mb-8">
              Error loading programs. Please try again later.
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="bg-gray-200 dark:bg-slate-800 rounded-lg h-96 animate-pulse"
                />
              ))}
            </div>
          ) : programs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {programs.map((program, index) => (
                <ProgramCard key={program.id} program={program} index={index} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-xl text-gray-500 dark:text-gray-400 mb-4">
                No programs available at the moment.
              </p>
              <Link
                href="/"
                className="text-amber-600 dark:text-amber-400 hover:underline font-semibold"
              >
                Return to Home
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-slate-900 dark:to-slate-800 py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">
            Want to Support These Programs?
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">
            Your donations help us expand our programs and reach more communities.
          </p>
          <motion.a
            href="/donate"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="inline-block px-10 py-4 bg-gradient-to-r from-amber-400 to-amber-500 text-slate-900 font-bold rounded-lg hover:shadow-xl transition-all"
          >
            Make a Donation
          </motion.a>
        </div>
      </section>
    </div>
  );
}

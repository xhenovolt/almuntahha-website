'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';

export default function ProgramCard({ program, index = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      whileHover={{ y: -10 }}
      className="h-full"
    >
      <Link href={`/programs/${program.slug}`}>
        <div className="bg-white dark:bg-slate-800 rounded-lg overflow-hidden shadow-lg hover:shadow-2xl transition-all cursor-pointer h-full flex flex-col">
          {/* Image Container */}
          <div className="relative h-48 w-full bg-gradient-to-br from-slate-300 to-slate-400 dark:from-slate-700 dark:to-slate-800 overflow-hidden">
            {program.featured_image ? (
              <Image
                src={program.featured_image}
                alt={program.title_en || program.title_ar}
                fill
                className="object-cover hover:scale-110 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
                <span className="text-white text-4xl">📖</span>
              </div>
            )}
          </div>

          {/* Content */}
          <div className="p-6 flex-1 flex flex-col">
            {/* Title */}
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 line-clamp-2">
              {program.title_en || 'Program'}
            </h3>

            {/* Arabic Title */}
            {program.title_ar && (
              <p className="text-sm text-amber-600 dark:text-amber-400 mb-3 line-clamp-1">
                {program.title_ar}
              </p>
            )}

            {/* Description */}
            <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 flex-1 line-clamp-3">
              {program.excerpt_en || program.excerpt_ar || 'Learn more about this program'}
            </p>

            {/* Footer */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-slate-700">
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wide">
                Learn More
              </span>
              <span className="text-amber-400 text-lg">→</span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

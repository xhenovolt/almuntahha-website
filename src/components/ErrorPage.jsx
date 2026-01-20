'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  AlertCircle,
  Lock,
  Shield,
  Search,
  AlertTriangle,
  Zap,
  Network,
  Wrench,
  Home,
  RotateCcw,
  ArrowRight
} from 'lucide-react';
import { getErrorDetails } from '@/lib/errors';

const iconMap = {
  AlertCircle,
  Lock,
  Shield,
  Search,
  AlertTriangle,
  Zap,
  Network,
  Wrench
};

export default function ErrorPage({ statusCode = 500, title, description, message, suggestedActionHref, suggestedAction }) {
  const errorDetails = getErrorDetails(statusCode);
  
  // Allow overrides
  const finalTitle = title || errorDetails.title;
  const finalDescription = description || errorDetails.description;
  const finalMessage = message || errorDetails.message;
  const finalAction = suggestedAction || errorDetails.suggestedAction;
  const finalHref = suggestedActionHref !== undefined ? suggestedActionHref : errorDetails.suggestedActionHref;
  
  const IconComponent = iconMap[errorDetails.icon];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1, delayChildren: 0.2 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  return (
    <div className={`min-h-screen w-full flex items-center justify-center px-4 py-12 ${errorDetails.bgColor}`}>
      <div className={`absolute inset-0 bg-gradient-to-br ${errorDetails.color} opacity-5 dark:opacity-10`} />
      
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 max-w-md w-full text-center"
      >
        {/* Icon */}
        <motion.div variants={itemVariants} className="flex justify-center mb-6">
          <div className={`w-20 h-20 rounded-full ${errorDetails.bgColor} flex items-center justify-center border-2 ${errorDetails.borderColor}`}>
            {IconComponent && (
              <IconComponent className={`w-10 h-10 text-gradient bg-gradient-to-r ${errorDetails.color} bg-clip-text text-transparent`} />
            )}
          </div>
        </motion.div>

        {/* Status Code */}
        <motion.div variants={itemVariants}>
          <div className="text-6xl font-black mb-4 bg-gradient-to-r from-amber-400 to-amber-600 dark:from-amber-300 dark:to-amber-500 bg-clip-text text-transparent">
            {statusCode}
          </div>
        </motion.div>

        {/* Title */}
        <motion.h1
          variants={itemVariants}
          className={`text-3xl md:text-4xl font-bold mb-3 ${errorDetails.textColor}`}
        >
          {finalTitle}
        </motion.h1>

        {/* Description */}
        <motion.p
          variants={itemVariants}
          className={`text-lg mb-4 ${errorDetails.textColor} opacity-80`}
        >
          {finalDescription}
        </motion.p>

        {/* Message */}
        <motion.p
          variants={itemVariants}
          className="text-base text-gray-600 dark:text-gray-400 mb-8"
        >
          {finalMessage}
        </motion.p>

        {/* CTA Buttons */}
        <motion.div variants={itemVariants} className="flex flex-col gap-3">
          {finalHref ? (
            <Link href={finalHref}>
              <button className={`w-full px-6 py-3 rounded-lg font-semibold transition-all duration-300 flex items-center justify-center gap-2 bg-gradient-to-r ${errorDetails.color} text-white hover:shadow-lg hover:scale-105`}>
                {finalAction === 'Retry' && <RotateCcw size={18} />}
                {finalAction === 'Go Home' && <Home size={18} />}
                {finalAction === 'Sign In' && <Lock size={18} />}
                {finalAction !== 'Retry' && finalAction !== 'Go Home' && finalAction !== 'Sign In' && <ArrowRight size={18} />}
                {finalAction}
              </button>
            </Link>
          ) : (
            <button
              onClick={() => window.location.reload()}
              className={`w-full px-6 py-3 rounded-lg font-semibold transition-all duration-300 flex items-center justify-center gap-2 bg-gradient-to-r ${errorDetails.color} text-white hover:shadow-lg hover:scale-105`}
            >
              <RotateCcw size={18} />
              {finalAction}
            </button>
          )}

          {/* Secondary action - always go home */}
          {finalAction !== 'Go Home' && (
            <Link href="/">
              <button className={`w-full px-6 py-3 rounded-lg font-semibold transition-all duration-300 flex items-center justify-center gap-2 ${errorDetails.bgColor} ${errorDetails.textColor} border-2 ${errorDetails.borderColor} hover:shadow-md`}>
                <Home size={18} />
                Go Home
              </button>
            </Link>
          )}
        </motion.div>

        {/* Support Link */}
        <motion.p variants={itemVariants} className="mt-8 text-sm text-gray-600 dark:text-gray-400">
          Need help?{' '}
          <Link href="/contact" className="text-amber-600 dark:text-amber-400 font-semibold hover:underline">
            Contact Support
          </Link>
        </motion.p>
      </motion.div>
    </div>
  );
}

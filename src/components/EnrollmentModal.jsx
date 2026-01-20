'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Loader } from 'lucide-react';

export default function EnrollmentModal({ course, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleEnroll = async (pricingPlanId = null) => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: course.id,
          pricingPlanId
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.data?.message || 'Enrollment failed');
      }

      // Success
      onSuccess();
    } catch (err) {
      console.error('Enrollment error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white dark:bg-slate-800 rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 p-6 flex items-center justify-between text-white">
          <h2 className="text-2xl font-bold">Enroll Now</h2>
          <button
            onClick={onClose}
            disabled={loading}
            className="hover:bg-blue-500/20 p-2 rounded-lg transition-colors disabled:opacity-50"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-8">
          {/* Course Summary */}
          <div className="mb-8">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              {course.title_en}
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              {course.short_description_en}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-300 p-4 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Pricing Plans */}
          {course.pricing_plans && course.pricing_plans.length > 0 ? (
            <div className="space-y-4 mb-8">
              {course.pricing_plans.map((plan) => (
                <motion.div
                  key={plan.id}
                  whileHover={{ scale: 1.02 }}
                  className="border-2 border-slate-200 dark:border-slate-700 rounded-lg p-4 cursor-pointer hover:border-blue-500 dark:hover:border-blue-400 transition-colors"
                  onClick={() => !loading && handleEnroll(plan.id)}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold text-slate-900 dark:text-white">
                        {plan.name}
                      </h4>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                        {plan.billingCycle === 'one-time' ? 'One-time payment' : `${plan.billingCycle} billing`}
                      </p>
                      {plan.trialDays > 0 && (
                        <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                          {plan.trialDays}-day free trial
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        ${plan.price.toFixed(2)}
                      </p>
                      {plan.discountPercentage > 0 && (
                        <p className="text-xs text-green-600 dark:text-green-400">
                          {plan.discountPercentage}% off
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : null}

          {/* Enrollment Button */}
          <button
            onClick={() => handleEnroll()}
            disabled={loading}
            className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-all flex items-center justify-center gap-2 mb-4"
          >
            {loading ? (
              <>
                <Loader size={20} className="animate-spin" />
                Processing...
              </>
            ) : course.is_paid ? (
              'Proceed to Payment'
            ) : (
              'Enroll Free'
            )}
          </button>

          {/* Features */}
          <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 space-y-2">
            <p className="text-sm font-semibold text-slate-900 dark:text-white mb-3">After enrollment:</p>
            {[
              'Access all course materials',
              'Track your progress',
              'Earn certificates',
              'Lifetime access',
              'Community support'
            ].map((feature, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <span className="text-green-600 dark:text-green-400">✓</span>
                {feature}
              </div>
            ))}
          </div>

          {/* Terms */}
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-6 text-center">
            By enrolling, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </motion.div>
    </div>
  );
}

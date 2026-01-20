'use client';

import { useFetchOrgInfo } from '@/lib/hooks';
import { motion } from 'framer-motion';
import { Heart, Smartphone, CreditCard, Banknote } from 'lucide-react';

export default function DonatePage() {
  const { orgInfo, loading } = useFetchOrgInfo();

  const donationOptions = [
    { amount: 25, label: 'Support a lesson' },
    { amount: 50, label: 'Support a student' },
    { amount: 100, label: 'Support a course' },
    { amount: 250, label: 'Support a program' },
  ];

  return (
    <div className="w-full">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-red-900 via-pink-900 to-red-900 text-white py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Heart className="mx-auto mb-4 text-red-300" size={48} />
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">Make a Donation</h1>
            <p className="text-xl text-gray-300">
              Your generous donation helps us continue our mission of Islamic education and community service.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Donation Options */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white text-center mb-12">
            Choose Your Donation Amount
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {donationOptions.map((option, index) => (
              <motion.button
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="p-6 bg-gradient-to-br from-red-50 to-pink-50 dark:from-slate-800 dark:to-slate-700 rounded-lg border-2 border-red-200 dark:border-red-800 hover:border-red-400 dark:hover:border-red-600 transition-all"
              >
                <div className="text-4xl font-bold text-red-600 dark:text-red-400 mb-2">
                  ${option.amount}
                </div>
                <p className="text-gray-700 dark:text-gray-300 font-semibold">
                  {option.label}
                </p>
              </motion.button>
            ))}
          </div>

          {/* Custom Amount */}
          <div className="max-w-md mx-auto bg-gray-50 dark:bg-slate-800 p-8 rounded-lg mb-12">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Custom Amount</h3>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <span className="absolute left-4 top-3 text-gray-500 font-bold">$</span>
                <input
                  type="number"
                  placeholder="Enter amount"
                  className="w-full pl-8 pr-4 py-3 border border-gray-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 dark:bg-slate-700 dark:text-white"
                />
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white font-bold rounded-lg hover:shadow-lg transition-all"
              >
                Donate
              </motion.button>
            </div>
          </div>
        </div>
      </section>

      {/* Payment Methods */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-50 to-red-50 dark:from-slate-900 dark:to-slate-800">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white text-center mb-12">
            Payment Methods
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* WhatsApp */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="bg-white dark:bg-slate-700 p-8 rounded-lg shadow-md"
            >
              <Smartphone className="text-green-500 mb-4" size={40} />
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">WhatsApp</h3>
              {!loading && orgInfo?.whatsapp_number && (
                <a
                  href={`https://wa.me/${orgInfo.whatsapp_number.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block px-6 py-3 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600 transition-all"
                >
                  Contact via WhatsApp
                </a>
              )}
              <p className="text-gray-600 dark:text-gray-300 mt-4 text-sm">
                {orgInfo?.whatsapp_number || 'WhatsApp available'}
              </p>
            </motion.div>

            {/* Bank Transfer */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="bg-white dark:bg-slate-700 p-8 rounded-lg shadow-md"
            >
              <Banknote className="text-blue-500 mb-4" size={40} />
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Bank Transfer</h3>
              {!loading && orgInfo?.bank_account_en && (
                <div className="bg-blue-50 dark:bg-slate-600 p-4 rounded mb-4 text-sm">
                  <p className="text-gray-700 dark:text-gray-300">
                    {orgInfo.bank_account_en}
                  </p>
                </div>
              )}
              <p className="text-gray-600 dark:text-gray-300 text-sm">
                Direct bank transfer details available upon request.
              </p>
            </motion.div>

            {/* Credit Card (Stripe) */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="bg-white dark:bg-slate-700 p-8 rounded-lg shadow-md"
            >
              <CreditCard className="text-purple-500 mb-4" size={40} />
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Credit Card</h3>
              <p className="text-gray-600 dark:text-gray-300 mb-4 text-sm">
                Secure payment processing powered by Stripe.
              </p>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-6 py-3 bg-purple-500 text-white font-bold rounded-lg hover:bg-purple-600 transition-all"
              >
                Pay with Card
              </motion.button>
            </motion.div>

            {/* PayPal */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="bg-white dark:bg-slate-700 p-8 rounded-lg shadow-md"
            >
              <div className="text-blue-600 dark:text-blue-400 mb-4 text-3xl font-bold">PP</div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">PayPal</h3>
              {!loading && orgInfo?.paypal_email && (
                <a
                  href={`https://www.paypal.me/${orgInfo.paypal_email}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-all"
                >
                  Donate via PayPal
                </a>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Impact Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white dark:bg-slate-950">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white text-center mb-12">
            How Your Donation Helps
          </h2>

          <div className="space-y-6">
            {[
              { icon: '📚', title: 'Education', description: 'Support Islamic education programs and scholarships' },
              { icon: '🕌', title: 'Community', description: 'Help build and maintain community centers' },
              { icon: '🤝', title: 'Support', description: 'Provide assistance to families in need' },
              { icon: '🌍', title: 'Global Impact', description: 'Reach communities worldwide with our message' },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="flex gap-4 items-start bg-gradient-to-r from-red-50 to-pink-50 dark:from-slate-800 dark:to-slate-700 p-6 rounded-lg"
              >
                <div className="text-4xl">{item.icon}</div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                    {item.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Tax Info */}
      <section className="bg-blue-50 dark:bg-slate-800 py-8 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-gray-700 dark:text-gray-300 text-sm">
            <span className="font-semibold">Tax Information:</span> Al-Muntahha is a registered non-profit organization.
            Your donation may be tax-deductible. Please consult with your tax advisor for more information.
          </p>
        </div>
      </section>
    </div>
  );
}

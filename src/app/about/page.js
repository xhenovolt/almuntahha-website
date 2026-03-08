'use client';

import { useFetchOrgInfo } from '@/lib/hooks';
import { motion } from 'framer-motion';
import { Target, Heart, Lightbulb, Users } from 'lucide-react';

export default function AboutPage() {
  const { orgInfo, loading } = useFetchOrgInfo();

  return (
    <div className="w-full">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-900 via-slate-900 to-blue-900 text-white py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">About Al-Muntahha</h1>
            <p className="text-xl text-gray-300">
              Dedicated to Islamic education and community service since our founding.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Organization Info */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white dark:bg-slate-950">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="prose dark:prose-invert max-w-none"
          >
            {!loading && orgInfo?.org_description_en && (
              <>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-6">
                  Our Mission
                </h2>
                <p className="text-lg text-gray-700 dark:text-gray-300 mb-8 leading-relaxed">
                  {orgInfo.org_description_en}
                </p>
              </>
            )}

            {!loading && orgInfo?.org_description_ar && (
              <>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-6 text-right">
                  رسالتنا
                </h2>
                <p className="text-lg text-gray-700 dark:text-gray-300 mb-8 leading-relaxed text-right">
                  {orgInfo.org_description_ar}
                </p>
              </>
            )}
          </motion.div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white text-center mb-12">
            Our Core Values
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="bg-white dark:bg-slate-700 p-8 rounded-lg shadow-md text-center"
            >
              <Lightbulb className="mx-auto mb-4 text-amber-400" size={40} />
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Knowledge</h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm">
                Promoting Islamic knowledge and understanding across all communities.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="bg-white dark:bg-slate-700 p-8 rounded-lg shadow-md text-center"
            >
              <Heart className="mx-auto mb-4 text-red-400" size={40} />
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Compassion</h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm">
                Serving others with genuine care and compassion in all our programs.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="bg-white dark:bg-slate-700 p-8 rounded-lg shadow-md text-center"
            >
              <Target className="mx-auto mb-4 text-blue-400" size={40} />
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Excellence</h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm">
                Striving for excellence in everything we do for our communities.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="bg-white dark:bg-slate-700 p-8 rounded-lg shadow-md text-center"
            >
              <Users className="mx-auto mb-4 text-green-400" size={40} />
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Community</h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm">
                Building strong communities based on Islamic principles and values.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Contact Information */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white dark:bg-slate-950">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white text-center mb-12">
            Contact Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Contact Details */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="space-y-6"
            >
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Address</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  {!loading && orgInfo?.address_en ? orgInfo.address_en : 'Bukyaye, Nakalama, Iganga'}
                </p>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Phone</h3>
                <a
                  href={`tel:${orgInfo?.phone || ''}`}
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {!loading && orgInfo?.phone ? orgInfo.phone : 'Phone Number'}
                </a>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Email</h3>
                <a
                  href={`mailto:${orgInfo?.email || ''}`}
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {!loading && orgInfo?.email ? orgInfo.email : 'Email Address'}
                </a>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">WhatsApp</h3>
                <a
                  href={`https://wa.me/${orgInfo?.whatsapp_number?.replace(/\D/g, '') || ''}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-green-600 dark:text-green-400 hover:underline"
                >
                  {!loading && orgInfo?.whatsapp_number ? orgInfo.whatsapp_number : 'WhatsApp Number'}
                </a>
              </div>
            </motion.div>

            {/* Quick Links to Social Media */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-slate-800 dark:to-slate-700 p-8 rounded-lg"
            >
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Follow Us</h3>
              <div className="space-y-3">
                {orgInfo?.facebook_url && (
                  <a
                    href={orgInfo.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                  >
                    → Facebook
                  </a>
                )}
                {orgInfo?.instagram_url && (
                  <a
                    href={orgInfo.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-pink-600 dark:text-pink-400 hover:underline font-semibold"
                  >
                    → Instagram
                  </a>
                )}
                {orgInfo?.youtube_url && (
                  <a
                    href={orgInfo.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-red-600 dark:text-red-400 hover:underline font-semibold"
                  >
                    → YouTube
                  </a>
                )}
                {orgInfo?.twitter_url && (
                  <a
                    href={orgInfo.twitter_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-blue-400 dark:text-blue-300 hover:underline font-semibold"
                  >
                    → Twitter
                  </a>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}

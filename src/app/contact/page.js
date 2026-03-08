'use client';

import { useState } from 'react';
import { useFetchOrgInfo } from '@/lib/hooks';
import { motion } from 'framer-motion';
import { Send, MapPin, Phone, Mail, MessageCircle } from 'lucide-react';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const { orgInfo, loading } = useFetchOrgInfo();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // In a real application, you would send this data to your backend
    console.log('Form submitted:', formData);
    setSubmitted(true);
    setTimeout(() => {
      setFormData({ name: '', email: '', subject: '', message: '' });
      setSubmitted(false);
    }, 3000);
  };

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
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">Contact Us</h1>
            <p className="text-xl text-gray-300">
              Have questions? We'd love to hear from you. Get in touch with us today.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Contact Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white dark:bg-slate-950">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Contact Information */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-8">
              Get in Touch
            </h2>

            {/* Address */}
            <div className="flex gap-4">
              <MapPin className="text-amber-400 flex-shrink-0 mt-1" size={24} />
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-1">Address</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  {!loading && orgInfo?.address_en ? orgInfo.address_en : 'Bukyaye, Nakalama, Iganga'}
                </p>
              </div>
            </div>

            {/* Phone */}
            <div className="flex gap-4">
              <Phone className="text-blue-400 flex-shrink-0 mt-1" size={24} />
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-1">Phone</h3>
                <a
                  href={`tel:${orgInfo?.phone || ''}`}
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {!loading && orgInfo?.phone ? orgInfo.phone : 'Phone Number'}
                </a>
              </div>
            </div>

            {/* Email */}
            <div className="flex gap-4">
              <Mail className="text-red-400 flex-shrink-0 mt-1" size={24} />
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-1">Email</h3>
                <a
                  href={`mailto:${orgInfo?.email || ''}`}
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {!loading && orgInfo?.email ? orgInfo.email : 'Email Address'}
                </a>
              </div>
            </div>

            {/* WhatsApp */}
            <div className="flex gap-4">
              <MessageCircle className="text-green-400 flex-shrink-0 mt-1" size={24} />
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-1">WhatsApp</h3>
                <a
                  href={`https://wa.me/${orgInfo?.whatsapp_number?.replace(/\D/g, '') || ''}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-green-600 dark:text-green-400 hover:underline"
                >
                  {!loading && orgInfo?.whatsapp_number ? orgInfo.whatsapp_number : 'WhatsApp Number'}
                </a>
              </div>
            </div>
          </motion.div>

          {/* Contact Form */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-2 bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-800 dark:to-slate-700 p-8 rounded-lg"
          >
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">
              Send us a Message
            </h2>

            {submitted && (
              <div className="bg-green-50 dark:bg-green-900 border border-green-200 dark:border-green-700 text-green-800 dark:text-green-100 px-4 py-3 rounded-lg mb-6">
                ✓ Thank you! Your message has been sent successfully.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Name */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Your Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                    placeholder="John Doe"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                    placeholder="john@example.com"
                  />
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Subject
                </label>
                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                  placeholder="How can we help?"
                />
              </div>

              {/* Message */}
              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Message
                </label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows={5}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-700 dark:text-white"
                  placeholder="Your message here..."
                />
              </div>

              {/* Submit Button */}
              <motion.button
                type="submit"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold rounded-lg hover:shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <Send size={20} />
                Send Message
              </motion.button>
            </form>
          </motion.div>
        </div>
      </section>

      {/* Quick Contact Options */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white text-center mb-12">
            Other Ways to Reach Us
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Live Chat */}
            <motion.a
              href={`https://wa.me/${orgInfo?.whatsapp_number?.replace(/\D/g, '') || ''}`}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              whileHover={{ y: -10 }}
              className="bg-white dark:bg-slate-700 p-8 rounded-lg shadow-md text-center hover:shadow-xl transition-all"
            >
              <MessageCircle className="mx-auto mb-4 text-green-500" size={40} />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">WhatsApp</h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm">
                Get instant responses via WhatsApp
              </p>
            </motion.a>

            {/* Email Support */}
            <motion.a
              href={`mailto:${orgInfo?.email || ''}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              whileHover={{ y: -10 }}
              className="bg-white dark:bg-slate-700 p-8 rounded-lg shadow-md text-center hover:shadow-xl transition-all"
            >
              <Mail className="mx-auto mb-4 text-blue-500" size={40} />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Email</h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm">
                Send us a detailed email
              </p>
            </motion.a>

            {/* Phone */}
            <motion.a
              href={`tel:${orgInfo?.phone || ''}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              whileHover={{ y: -10 }}
              className="bg-white dark:bg-slate-700 p-8 rounded-lg shadow-md text-center hover:shadow-xl transition-all"
            >
              <Phone className="mx-auto mb-4 text-red-500" size={40} />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Phone</h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm">
                Call us for immediate assistance
              </p>
            </motion.a>
          </div>
        </div>
      </section>
    </div>
  );
}

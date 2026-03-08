'use client';

import Link from 'next/link';
import { Facebook, Instagram, Youtube, Twitter, Mail, Phone, MapPin } from 'lucide-react';
import { useFetchOrgInfo } from '@/lib/hooks';

export default function Footer() {
  const { orgInfo, loading } = useFetchOrgInfo();

  if (loading) {
    return (
      <footer className="bg-slate-900 dark:bg-slate-950 text-white py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="animate-pulse">Loading...</div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-gradient-to-r from-slate-900 to-blue-900 dark:from-slate-950 dark:to-slate-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          {/* Organization Info */}
          <div>
            <h3 className="text-xl font-bold mb-4 text-amber-400">Al-Muntahha</h3>
            <p className="text-sm text-gray-300 mb-4">
              {orgInfo?.org_description_en || 'Islamic organization dedicated to knowledge and community service'}
            </p>
            <p className="text-sm text-gray-300 mb-2 flex items-center gap-2">
              <Phone size={16} /> {orgInfo?.phone || '+(256) 741 803 803'}
            </p>
            <p className="text-sm text-gray-300 mb-2 flex items-center gap-2">
              <Mail size={16} /> {orgInfo?.email || 'info@almuntahha.org'}
            </p>
            <p className="text-sm text-gray-300 flex items-center gap-2">
              <MapPin size={16} /> {orgInfo?.address_en || 'Bukyaye, Nakalama, Iganga'}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-bold mb-4 text-amber-400">Quick Links</h4>
            <ul className="space-y-2">
              <li><Link href="/" className="text-gray-300 hover:text-amber-400">Home</Link></li>
              <li><Link href="/about" className="text-gray-300 hover:text-amber-400">About</Link></li>
              <li><Link href="/programs" className="text-gray-300 hover:text-amber-400">Programs</Link></li>
              <li><Link href="/courses" className="text-gray-300 hover:text-amber-400">Courses</Link></li>
            </ul>
          </div>

          {/* Programs */}
          <div>
            <h4 className="font-bold mb-4 text-amber-400">Programs</h4>
            <ul className="space-y-2">
              <li><Link href="/programs" className="text-gray-300 hover:text-amber-400">Ramadhan</Link></li>
              <li><Link href="/programs" className="text-gray-300 hover:text-amber-400">Qurbani</Link></li>
              <li><Link href="/programs" className="text-gray-300 hover:text-amber-400">Education</Link></li>
              <li><Link href="/programs" className="text-gray-300 hover:text-amber-400">Community</Link></li>
            </ul>
          </div>

          {/* Follow Us */}
          <div>
            <h4 className="font-bold mb-4 text-amber-400">Follow Us</h4>
            <div className="flex gap-4 mb-4">
              {orgInfo?.facebook_url && (
                <a href={orgInfo.facebook_url} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-blue-400">
                  <Facebook size={20} />
                </a>
              )}
              {orgInfo?.instagram_url && (
                <a href={orgInfo.instagram_url} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-pink-400">
                  <Instagram size={20} />
                </a>
              )}
              {orgInfo?.youtube_url && (
                <a href={orgInfo.youtube_url} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-red-400">
                  <Youtube size={20} />
                </a>
              )}
              {orgInfo?.twitter_url && (
                <a href={orgInfo.twitter_url} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-blue-400">
                  <Twitter size={20} />
                </a>
              )}
            </div>
            <p className="text-sm text-gray-400">
              WhatsApp: {orgInfo?.whatsapp_number || '+(256) 741 803 803'}
            </p>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-700 py-8">
          <div className="text-center text-gray-400 text-sm">
            <p>&copy; {new Date().getFullYear()}  Al-Muntahha. All rights reserved.</p>
            <p className="mt-2">Dedicated to Islamic education and community service</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

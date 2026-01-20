/**
 * Mock data for development/fallback
 * Used when database is unavailable
 */

export const mockOrgInfo = {
  organizationName: 'Al-Muntahha Islamic Organization',
  organizationDescription: 'A leading Islamic non-profit organization providing education, community services, and spiritual guidance.',
  contactEmail: 'info@almuntahha.org',
  contactPhone: '+256 741 341 483',
  address: '123 Islamic Center Road, Your City, State 12345',
  socialMedia: {
    facebook: 'https://facebook.com/almuntahha',
    twitter: 'https://twitter.com/almuntahha',
    instagram: 'https://instagram.com/almuntahha',
    linkedin: 'https://linkedin.com/company/almuntahha',
  },
};

export const mockPages = [
  {
    id: 1,
    title: 'Home',
    slug: 'home',
    description: 'Welcome to Al-Muntahha',
    content: 'Discover our Islamic services and community programs.',
  },
  {
    id: 2,
    title: 'About Us',
    slug: 'about',
    description: 'About Al-Muntahha',
    content: 'Learn about our mission, vision, and history.',
  },
];

export const mockPrograms = [
  {
    id: 1,
    title: 'Islamic Education',
    slug: 'islamic-education',
    description: 'Comprehensive Islamic education programs',
    content: 'Learn Quran, Islamic history, and Islamic principles.',
  },
  {
    id: 2,
    title: 'Community Services',
    slug: 'community-services',
    description: 'Community support and social services',
    content: 'Supporting our community through various programs.',
  },
];

export const mockCourses = [
  {
    id: 1,
    title: 'Quranic Studies',
    slug: 'quranic-studies',
    description: 'In-depth Quranic studies course',
    price: 99,
    currency: 'USD',
  },
  {
    id: 2,
    title: 'Islamic History',
    slug: 'islamic-history',
    description: 'Islamic history and civilization course',
    price: 79,
    currency: 'USD',
  },
];

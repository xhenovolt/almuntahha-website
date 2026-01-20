import ErrorPage from '@/components/ErrorPage';

export const metadata = {
  title: 'Page Not Found | Al-Muntahha',
  description: 'The page you are looking for does not exist.',
};

export default function NotFoundPage() {
  return <ErrorPage statusCode={404} />;
}

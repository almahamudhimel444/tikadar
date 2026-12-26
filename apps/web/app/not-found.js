import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { NotFoundView } from '@/views/StaticViews';

export const metadata = { title: 'পাতা পাওয়া যায়নি | ঠিকাদার', robots: { index: false } };

export default function NotFound() {
  return (
    <div lang="bn">
      <Header lang="bn" />
      <main><NotFoundView lang="bn" /></main>
      <Footer lang="bn" />
    </div>
  );
}

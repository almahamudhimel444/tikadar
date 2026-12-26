import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Home from '@/views/Home';
import { SITE_URL } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export const metadata = {
  alternates: {
    canonical: '/',
    languages: { bn: '/', en: '/en' },
  },
};

export default function Page() {
  return (
    <div lang="bn">
      <Header lang="bn" />
      <main><Home lang="bn" /></main>
      <Footer lang="bn" />
    </div>
  );
}

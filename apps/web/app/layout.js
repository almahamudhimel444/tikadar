import './globals.css';
import { SITE_URL } from '@/lib/i18n';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'ঠিকাদার | Tikadar — রাজশাহীতে ঠিকাদার, নির্মাণসামগ্রী ও হোম সার্ভিস',
    template: '%s',
  },
  description: 'রাজশাহীতে ঠিকাদার, নির্মাণসামগ্রী, AC সার্ভিস, ইলেকট্রিশিয়ান ও প্লাম্বার খুঁজুন। আগে দাম জানুন, রেটিং দেখুন, বুক করুন।',
  icons: { icon: '/favicon.svg' },
  openGraph: { siteName: 'Tikadar', type: 'website', locale: 'bn_BD' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="bn">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}

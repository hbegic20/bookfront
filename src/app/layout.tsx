import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: 'bs', namespace: 'platform' });
  return { title: t('title'), icons: { icon: '/favicon.ico' } };
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="bs" className="h-full antialiased" suppressHydrationWarning>
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}

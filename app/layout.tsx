import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    template: '%s | 4RGE',
    default: '4RGE | The Zero-Setup Execution Environment',
  },
  description:
    'A sandboxed, zero-setup execution environment for modern developers. Bypass the boilerplate, write raw code, and deploy directly in-browser.',
  openGraph: {
    title: '4RGE',
    description:
      'A sandboxed, zero-setup execution environment for modern developers. Bypass the boilerplate, write raw code, and deploy directly in-browser.',
    url: 'https://4rge.dev',
    siteName: '4RGE',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: '4RGE',
    description:
      'A sandboxed, zero-setup execution environment for modern developers. Bypass the boilerplate, write raw code, and deploy directly in-browser.',
  },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

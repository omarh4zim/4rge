import type { Metadata, Viewport } from 'next';
import {
  Atkinson_Hyperlegible_Mono,
  Atkinson_Hyperlegible_Next,
  Big_Shoulders,
  Big_Shoulders_Stencil,
} from 'next/font/google';
import './globals.css';

const display = Big_Shoulders({
  variable: '--font-big-shoulders',
  subsets: ['latin'],
  adjustFontFallback: false,
  axes: ['opsz'],
});

const stamp = Big_Shoulders_Stencil({
  variable: '--font-big-shoulders-stencil',
  subsets: ['latin'],
  adjustFontFallback: false,
  weight: ['800'],
});

const body = Atkinson_Hyperlegible_Next({
  variable: '--font-atkinson',
  subsets: ['latin'],
  adjustFontFallback: false,
});

const mono = Atkinson_Hyperlegible_Mono({
  variable: '--font-atkinson-mono',
  subsets: ['latin'],
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: {
    template: '%s · 4RGE',
    default: '4RGE · Your class, turned into a tutor',
  },
  description:
    "Practice and an AI tutor built only from your teacher's own Flutter and Dart lectures. Every example runs in the browser.",
  openGraph: {
    title: '4RGE',
    description:
      "Practice and an AI tutor built only from your teacher's own Flutter and Dart lectures.",
    siteName: '4RGE',
    locale: 'en_US',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#0c1322',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${stamp.variable} ${body.variable} ${mono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

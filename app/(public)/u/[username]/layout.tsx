import { notFound } from 'next/navigation';
import { loadPublicProfile } from './load';

/** Checks visibility before loading.tsx streams, so a hidden profile is a real 404. */
export default async function ProfileLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ username: string }>;
}) {
  if (!(await loadPublicProfile((await params).username))) notFound();
  return children;
}

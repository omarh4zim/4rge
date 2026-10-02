import { notFound, redirect } from 'next/navigation';

/** Old profile URLs → /u/[username] (doc 05). */
export default async function OldProfileRedirect({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  let name: string;
  try {
    name = decodeURIComponent(username);
  } catch {
    notFound();
  }
  redirect(`/u/${encodeURIComponent(name)}`);
}

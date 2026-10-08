import { notFound } from 'next/navigation';
import { DevRunner } from './DevRunner';

export const dynamic = 'force-dynamic';

/**
 * Developer harness for the runner and Checks (e2e/runner.spec.ts). Never
 * served by a production build.
 */
export default async function DevRunnerPage({
  searchParams,
}: {
  searchParams: Promise<{ exercise?: string; stdin?: string }>;
}) {
  if (process.env.NODE_ENV === 'production') notFound();
  const sp = await searchParams;
  return (
    <DevRunner exerciseId={sp.exercise ?? null} stdin={sp.stdin ?? null} />
  );
}

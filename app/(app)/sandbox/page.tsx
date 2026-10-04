import { SandboxClient } from './SandboxClient';

export const metadata = { title: 'Sandbox · 4RGE' };

/** The Flutter sandbox (doc 13 §3). `?template=<id>` opens a starter template. */
export default async function SandboxPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const { template } = await searchParams;
  return <SandboxClient initialTemplateId={template} />;
}

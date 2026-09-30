import { Navbar } from '@/components/layout/Navbar';
import { WorkspaceLayout } from '@/components/layout/WorkspaceLayout';
import { LoginForm } from '@/components/auth/LoginForm';
import { StepProgress } from '@/components/auth/StepProgress';
import { notFound } from 'next/navigation';

export default function DevUIPage() {
  // Component gallery for local development only.
  if (process.env.NODE_ENV === 'production') notFound();
  return (
    <div className="min-h-screen bg-background text-foreground pb-20">
      <div className="border-b border-border bg-surface px-8 py-4">
        <h1 className="text-2xl font-bold">
          Design System & UI Components Sandbox
        </h1>
        <p className="text-sm text-muted">
          A dedicated route for visually testing components in isolation.
        </p>
      </div>

      <div className="space-y-16 p-8">
        {/* Navbar */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-border pb-2">
            1. Main App Navbar
          </h2>
          <div className="rounded-xl overflow-hidden border border-border shadow-md">
            <Navbar />
          </div>
        </section>

        {/* Auth Cards */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-border pb-2">
            2. Auth form + step progress
          </h2>
          <div className="mx-auto max-w-md space-y-6 border-2 border-border bg-surface p-6">
            <StepProgress current={2} />
            <LoginForm showDevBypass={false} />
          </div>
        </section>

        {/* Workspace Layout */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-border pb-2">
            3. 3-Pane Workspace Layout
          </h2>
          <div className="rounded-xl overflow-hidden border border-border h-[800px] bg-background">
            <Navbar />
            <WorkspaceLayout>
              {`// Code Editor Placeholder
void main() {
  runApp(MyApp());
}`}
            </WorkspaceLayout>
          </div>
        </section>
      </div>
    </div>
  );
}

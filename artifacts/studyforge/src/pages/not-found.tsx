import { AlertCircle } from 'lucide-react';
import { Link } from 'wouter';

export default function NotFound() {
  return (
    <div className="sf-noise flex min-h-[100dvh] items-center justify-center bg-background px-5 text-foreground">
      <div className="w-full max-w-md text-center sf-enter">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#fff1ee] text-[#c36b52]"><AlertCircle size={25} /></span>
        <p className="sf-mono mt-7 text-xs text-[#c36b52]">404 / blank page</p>
        <h1 className="sf-display mt-3 text-5xl">That page wandered off.</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">The useful things are still right where you left them.</p>
        <Link href="/" className="mt-7 inline-flex items-center rounded-xl bg-secondary px-5 py-3 text-sm font-bold text-secondary-foreground hover:-translate-y-0.5" data-testid="link-not-found-home">Back to StudyForge</Link>
      </div>
    </div>
  );
}

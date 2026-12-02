import { SignInButton } from "./sign-in-button";

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-[320px] text-center">
        <div className="mx-auto mb-6 size-9 rounded-lg bg-accent" />
        <h1 className="text-[17px] font-semibold tracking-tight">Welcome back</h1>
        <p className="mt-1 text-[13px] text-muted">Notes, tasks and calendar in one place.</p>
        <div className="mt-8">
          <SignInButton />
        </div>
      </div>
    </main>
  );
}

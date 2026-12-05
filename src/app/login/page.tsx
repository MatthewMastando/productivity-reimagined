import { SignInButton } from "./sign-in-button";

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-bg px-4">
      <div className="w-full max-w-[320px] text-center">
        <div className="mx-auto mb-6 grid size-10 place-items-center rounded-[12px] bg-fg">
          <div className="size-4 rounded-[5px] bg-accent" />
        </div>
        <h1 className="text-[22px] font-semibold tracking-tight">Productivity</h1>
        <p className="mt-1 text-[15px] text-muted">Notes, tasks and calendar in one quiet place.</p>
        <div className="mt-8">
          <SignInButton />
        </div>
      </div>
    </main>
  );
}

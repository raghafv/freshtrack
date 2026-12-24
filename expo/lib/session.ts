// The phone's account connection file is created by Lovable at the start of the next run.
// Until then this keeps the app compiling; the real helpers replace this body.
export type AppSession = { user: { email?: string } } | null;

export const SIGN_IN_READY = false;

export function useSession(): { session: AppSession; loading: boolean } {
  return { session: null, loading: false };
}

export async function signIn(_email: string, _password: string): Promise<void> {
  throw new Error("sign-in-not-ready");
}

export async function signUp(_email: string, _password: string): Promise<void> {
  throw new Error("sign-in-not-ready");
}

export async function signOut(): Promise<void> {}

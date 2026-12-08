import { backend } from "@/lib/backend";

export type SessionUser = { id: string; email: string; name: string };

const toUser = (u: { id: string; email?: string; name?: string } | undefined | null): SessionUser | null =>
  u ? { id: u.id, email: u.email ?? "", name: u.name ?? "" } : null;

/** The signed-in user, or null. Never throws: an unreachable backend reads as signed out. */
export async function fetchSessionUser(): Promise<SessionUser | null> {
  const { data } = await backend().auth.getSession();
  return toUser(data.session?.user);
}

export type AuthFailure = { code: string; message: string };

const failure = (error: { code?: string; message?: string; status?: number } | null): AuthFailure | null => {
  if (!error) return null;
  if (error.status === 0) return { code: "unreachable", message: "Can't reach the server." };
  return { code: error.code ?? "unknown", message: error.message ?? "Something went wrong." };
};

export async function signIn(email: string, password: string): Promise<AuthFailure | null> {
  const { error } = await backend().auth.signIn.email({ email, password });
  return failure(error);
}

export async function signOut(): Promise<void> {
  await backend().auth.signOut();
}

export async function requestPasswordReset(email: string, redirectTo: string): Promise<AuthFailure | null> {
  const { error } = await backend().auth.requestPasswordReset({ email, redirectTo });
  return failure(error);
}

export async function resetPassword(token: string, newPassword: string): Promise<AuthFailure | null> {
  const { error } = await backend().auth.resetPassword({ token, newPassword });
  return failure(error);
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<AuthFailure | null> {
  const { error } = await backend().auth.changePassword({ currentPassword, newPassword, revokeOtherSessions: false });
  return failure(error);
}

/** Human wording for the auth error codes the sign-in screens can hit. */
export function describeAuthFailure(f: AuthFailure): string {
  switch (f.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "Wrong email or password.";
    case "EMAIL_NOT_VERIFIED":
      return "Check your inbox for a verification link first.";
    case "PASSWORD_TOO_SHORT":
      return "Password is too short (10 characters minimum).";
    case "INVALID_TOKEN":
    case "TOKEN_EXPIRED":
      return "That reset link has expired. Request a new one.";
    case "over_request_rate_limit":
      return "Too many attempts. Wait a minute and try again.";
    case "unreachable":
      return f.message;
    default:
      return f.message;
  }
}

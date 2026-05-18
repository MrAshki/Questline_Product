"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import type { SafeUser, UserRole } from "../../lib/auth-client";
import { getMe } from "../../lib/auth-client";
import {
  clearAuthSession,
  getAccessToken,
  getStoredUser,
  updateStoredUser
} from "../../lib/auth-storage";
import { Card, LockedState } from "../ui";

type AuthStatus = "checking" | "authenticated" | "guest";

type AuthState = {
  accessToken: string | null;
  status: AuthStatus;
  user: SafeUser | null;
};

type AuthGuardRenderProps = {
  accessToken: string;
  user: SafeUser;
};

type RequireAuthProps = {
  children: ReactNode | ((props: AuthGuardRenderProps) => ReactNode);
  loadingFallback?: ReactNode;
};

type RequireRoleProps = RequireAuthProps & {
  allowedRoles: UserRole[];
  deniedFallback?: ReactNode;
};

type RoleSelectionGuardProps = {
  children: (props: {
    accessToken: string;
    user: SafeUser | null;
  }) => ReactNode;
  loadingFallback?: ReactNode;
};

const defaultCopy = {
  loading: "در حال بررسی حساب...",
  deniedTitle: "دسترسی محدود است",
  deniedDescription: "این بخش برای نقش حساب شما فعال نیست."
};

export function useResolvedAuth(): AuthState {
  const [state, setState] = useState<AuthState>({
    accessToken: null,
    status: "checking",
    user: null
  });

  useEffect(() => {
    let isMounted = true;

    async function resolveAuth() {
      const accessToken = getAccessToken();

      if (!accessToken) {
        clearAuthSession();

        if (isMounted) {
          setState({
            accessToken: null,
            status: "guest",
            user: null
          });
        }

        return;
      }

      const storedUser = getStoredUser();

      if (storedUser) {
        if (isMounted) {
          setState({
            accessToken,
            status: "authenticated",
            user: storedUser
          });
        }

        return;
      }

      try {
        const result = await getMe(accessToken);
        updateStoredUser(result.user);

        if (isMounted) {
          setState({
            accessToken,
            status: "authenticated",
            user: result.user
          });
        }
      } catch {
        clearAuthSession();

        if (isMounted) {
          setState({
            accessToken: null,
            status: "guest",
            user: null
          });
        }
      }
    }

    void resolveAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  return state;
}

export function RequireAuth({
  children,
  loadingFallback = <AuthLoadingState />
}: RequireAuthProps) {
  const router = useRouter();
  const auth = useResolvedAuth();

  useEffect(() => {
    if (auth.status === "guest") {
      router.replace("/login");
    }
  }, [auth.status, router]);

  if (auth.status === "checking" || auth.status === "guest") {
    return <>{loadingFallback}</>;
  }

  if (!auth.accessToken || !auth.user) {
    return <>{loadingFallback}</>;
  }

  return (
    <>
      {typeof children === "function"
        ? children({ accessToken: auth.accessToken, user: auth.user })
        : children}
    </>
  );
}

export function RequireRole({
  allowedRoles,
  children,
  deniedFallback = <RoleDeniedState />,
  loadingFallback = <AuthLoadingState />
}: RequireRoleProps) {
  const router = useRouter();
  const auth = useResolvedAuth();

  useEffect(() => {
    if (auth.status === "guest") {
      router.replace("/login");
      return;
    }

    if (auth.status === "authenticated" && auth.user && !auth.user.role) {
      router.replace("/role-selection");
    }
  }, [auth.status, auth.user, router]);

  if (
    auth.status === "checking" ||
    auth.status === "guest" ||
    (auth.status === "authenticated" && auth.user && !auth.user.role)
  ) {
    return <>{loadingFallback}</>;
  }

  if (!auth.accessToken || !auth.user) {
    return <>{loadingFallback}</>;
  }

  if (!auth.user.role || !allowedRoles.includes(auth.user.role)) {
    return <>{deniedFallback}</>;
  }

  return (
    <>
      {typeof children === "function"
        ? children({ accessToken: auth.accessToken, user: auth.user })
        : children}
    </>
  );
}

export function RoleSelectionGuard({
  children,
  loadingFallback = <AuthLoadingState />
}: RoleSelectionGuardProps) {
  const router = useRouter();
  const auth = useResolvedAuth();

  useEffect(() => {
    if (auth.status === "guest") {
      router.replace("/login");
    }
  }, [auth.status, router]);

  if (auth.status === "checking" || auth.status === "guest") {
    return <>{loadingFallback}</>;
  }

  if (!auth.accessToken) {
    return <>{loadingFallback}</>;
  }

  return <>{children({ accessToken: auth.accessToken, user: auth.user })}</>;
}

function AuthLoadingState() {
  return (
    <Card>
      <p className="text-ql-body text-secondary">{defaultCopy.loading}</p>
    </Card>
  );
}

function RoleDeniedState() {
  return (
    <LockedState
      description={defaultCopy.deniedDescription}
      title={defaultCopy.deniedTitle}
    />
  );
}

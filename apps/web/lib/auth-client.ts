export type UserRole =
  | "ATHLETE"
  | "COACH"
  | "CLUB_ADMIN"
  | "PARENT"
  | "SUPER_ADMIN"
  | "MODERATOR";

export type SafeUser = {
  id: string;
  mobile: string;
  email: string | null;
  role: UserRole | null;
  status: string;
  displayName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  user: SafeUser;
};

type ApiSuccess<T> = {
  success: true;
  data: T;
};

type ApiFailure = {
  success: false;
  error?: {
    message?: string;
    details?: unknown;
  };
};

type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:4000/api";

export type RegisterPayload = {
  mobile: string;
  password: string;
  email?: string;
  displayName?: string;
};

export type LoginPayload = {
  mobile: string;
  password: string;
};

export async function register(payload: RegisterPayload) {
  return request<{ user: SafeUser }>("/auth/register", {
    method: "POST",
    body: payload
  });
}

export async function login(payload: LoginPayload) {
  return request<AuthSession>("/auth/login", {
    method: "POST",
    body: payload
  });
}

export async function getMe(accessToken: string) {
  return request<{ user: SafeUser }>("/auth/me", {
    accessToken
  });
}

export async function refresh(refreshToken: string) {
  return request<AuthSession>("/auth/refresh", {
    method: "POST",
    body: { refreshToken }
  });
}

export async function logout(refreshToken: string) {
  return request<{ loggedOut: boolean }>("/auth/logout", {
    method: "POST",
    body: { refreshToken }
  });
}

export async function selectRole(accessToken: string, role: "COACH" | "ATHLETE") {
  return request<{ user: SafeUser }>("/auth/select-role", {
    method: "POST",
    accessToken,
    body: { role }
  });
}

async function request<T>(
  path: string,
  options: {
    method?: "GET" | "POST";
    body?: unknown;
    accessToken?: string;
  } = {}
): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.accessToken
        ? { Authorization: `Bearer ${options.accessToken}` }
        : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const result = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | null;

  if (!response.ok || !result?.success) {
    throw new Error(readApiError(result));
  }

  return result.data;
}

function readApiError(result: ApiResponse<unknown> | null): string {
  if (result && !result.success && result.error?.message) {
    return result.error.message;
  }

  return "درخواست انجام نشد. دوباره تلاش کن.";
}

import axios, { AxiosError } from "axios";
import { API_BASE_URL } from "../config";

const ACCESS_KEY = "wms.access";
const REFRESH_KEY = "wms.refresh";

export const tokens = {
  get access() { return localStorage.getItem(ACCESS_KEY); },
  get refresh() { return localStorage.getItem(REFRESH_KEY); },
  set(access: string, refresh?: string) {
    localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export const http = axios.create({ baseURL: API_BASE_URL });

http.interceptors.request.use((config) => {
  if (tokens.access) config.headers.Authorization = `Bearer ${tokens.access}`;
  return config;
});

// On a 401, try the refresh token once, then retry the original request.
let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (!tokens.refresh) return null;
  try {
    const { data } = await axios.post(`${API_BASE_URL}/api/auth/refresh/`, { refresh: tokens.refresh });
    tokens.set(data.access, data.refresh);
    return data.access as string;
  } catch {
    return null;
  }
}

type RetryConfig = { _retried?: boolean; url?: string };

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (typeof error.config & RetryConfig) | undefined;
    const isAuthCall = original?.url?.includes("/api/auth/login/");
    if (error.response?.status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      refreshing = refreshing ?? refreshAccessToken().finally(() => { refreshing = null; });
      const access = await refreshing;
      if (access) {
        original.headers.Authorization = `Bearer ${access}`;
        return http(original);
      }
      tokens.clear();
      window.dispatchEvent(new Event("wms:signed-out"));
    }
    return Promise.reject(error);
  },
);

export interface ApiProblem {
  status: number | null;
  code: string;
  message: string;
  fieldErrors: Record<string, string[]>;
}

/** Turn any thrown value into a message the UI can show. */
export function toProblem(error: unknown): ApiProblem {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return { status: null, code: "network", message: "Cannot reach the server. Check your connection and try again.", fieldErrors: {} };
    }
    const body = error.response.data ?? {};
    return {
      status: error.response.status,
      code: body.code ?? "error",
      message: body.detail ?? "Something went wrong. Please try again.",
      fieldErrors: body.errors ?? {},
    };
  }
  return { status: null, code: "unknown", message: "Something went wrong. Please try again.", fieldErrors: {} };
}

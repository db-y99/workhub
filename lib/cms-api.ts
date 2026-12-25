import { env } from "@/config/env";
import { CMS_API, CMS_FILE_NAME_PATTERN } from "@/constants/cms";

export const getCmsApiOrigin = (): string =>
  env.CMS_API_ORIGIN?.trim() || CMS_API.DEFAULT_ORIGIN;

export const getCmsApiBaseUrl = (): string | null => {
  const url = env.CMS_API_URL?.trim().replace(/\/$/, "");
  return url || null;
};

export const getCmsApiLogin = (): string =>
  env.CMS_API_LOGIN?.trim() || CMS_API.DEFAULT_LOGIN;

export const cmsApiHeaders = (init?: HeadersInit): Headers => {
  const headers = new Headers(init);
  const origin = getCmsApiOrigin();
  headers.set("Origin", origin);
  if (!headers.has("Referer")) {
    headers.set("Referer", `${origin}/`);
  }
  return headers;
};

export const cmsFetch = (
  input: string,
  init?: RequestInit
): Promise<Response> =>
  fetch(input, {
    ...init,
    cache: "no-store",
    headers: cmsApiHeaders(init?.headers),
  });

export const sanitizeCmsFileName = (value: string | null): string | null => {
  if (!value) return null;
  const fileName = value.trim();
  if (!fileName || fileName.includes("..")) return null;
  if (fileName.includes("/") || fileName.includes("\\")) return null;
  if (!CMS_FILE_NAME_PATTERN.test(fileName)) return null;
  return fileName;
};

export const buildCmsFileProxyUrl = (fileName: string): string =>
  `${CMS_API.FILE_PROXY_PATH}?file=${encodeURIComponent(fileName)}`;

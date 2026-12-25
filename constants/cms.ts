/** Cấu hình gọi CMS Y99 từ WorkHub, cùng Origin mà cms-y99 đang gửi. */

export const CMS_API = {
  DEFAULT_ORIGIN: "https://y99.vn",
  DEFAULT_LOGIN: "372",
  FILE_PROXY_PATH: "/api/cms/files",
} as const;

export const CMS_FILE_NAME_PATTERN = /^[A-Za-z0-9._-]+$/;

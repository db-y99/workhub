/**
 * Loại tài nguyên công ty (tài khoản, máy tính, khác).
 */

export const RESOURCE_TYPE = {
  ACCOUNT: "account",
  COMPUTER: "computer",
  OTHER: "other",
} as const;

export type ResourceType = (typeof RESOURCE_TYPE)[keyof typeof RESOURCE_TYPE];

/** Nhãn hiển thị cho loại tài nguyên (thống kê, UI) */
export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  [RESOURCE_TYPE.ACCOUNT]: "Tài khoản",
  [RESOURCE_TYPE.COMPUTER]: "Máy tính / Thiết bị",
  [RESOURCE_TYPE.OTHER]: "Khác",
} as const;

/** Xuất danh sách tài nguyên công ty ra Excel */
export const COMPANY_RESOURCE_EXPORT = {
  SHEET_NAME: "Tài nguyên",
  FILE_PREFIX: "tai-nguyen-cong-ty",
  PAGE_SIZE: 1000,
  UNASSIGNED_LABEL: "Chưa giao",
  MIME_TYPE:
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
} as const;

export const COMPANY_RESOURCE_EXPORT_COLUMNS = {
  NAME: "Tên tài nguyên",
  TYPE: "Loại",
  DESCRIPTION: "Mô tả",
  ASSIGNEE_NAME: "Người đang giữ",
  ASSIGNEE_EMAIL: "Email người giữ",
  NOTES: "Ghi chú",
  CREATED_AT: "Ngày tạo",
  UPDATED_AT: "Ngày cập nhật",
} as const;

import * as XLSX from "xlsx";

import {
  COMPANY_RESOURCE_EXPORT,
  COMPANY_RESOURCE_EXPORT_COLUMNS,
  RESOURCE_TYPE,
  RESOURCE_TYPE_LABELS,
  type ResourceType,
} from "@/constants/resources";
import { formatDate } from "@/lib/functions";
import type {
  CompanyResourceWithAssignee,
  TCompanyResourceExportRow,
  TCompanyResourcesListResponse,
} from "@/types/company-resource.types";

const VALID_TYPES = Object.values(RESOURCE_TYPE);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isResourceType = (value: unknown): value is ResourceType =>
  typeof value === "string" && VALID_TYPES.some((type) => type === value);

const toFiniteNumber = (value: unknown, fallback: number): number => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
};

const parseAssignee = (
  value: unknown
): CompanyResourceWithAssignee["assignee"] => {
  if (!isRecord(value) || typeof value.id !== "string") return null;

  return {
    id: value.id,
    full_name: typeof value.full_name === "string" ? value.full_name : "",
    email: typeof value.email === "string" ? value.email : "",
  };
};

const parseResource = (value: unknown): CompanyResourceWithAssignee | null => {
  if (!isRecord(value) || typeof value.id !== "string") return null;
  if (typeof value.name !== "string") return null;

  const type = isResourceType(value.type) ? value.type : RESOURCE_TYPE.OTHER;

  return {
    id: value.id,
    name: value.name,
    type,
    description: typeof value.description === "string" ? value.description : null,
    assigned_to: typeof value.assigned_to === "string" ? value.assigned_to : null,
    notes: typeof value.notes === "string" ? value.notes : null,
    created_at: typeof value.created_at === "string" ? value.created_at : "",
    updated_at: typeof value.updated_at === "string" ? value.updated_at : "",
    deleted_at: typeof value.deleted_at === "string" ? value.deleted_at : null,
    assignee: parseAssignee(value.assignee),
  };
};

const parseJsonValue = (value: unknown): unknown => {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
};

export const parseCompanyResourcesListResponse = (
  data: unknown
): TCompanyResourcesListResponse | null => {
  const parsed = parseJsonValue(data);
  if (!isRecord(parsed) || !Array.isArray(parsed.resources)) return null;

  const resources: CompanyResourceWithAssignee[] = [];
  for (const item of parsed.resources) {
    const resource = parseResource(item);
    if (resource) resources.push(resource);
  }

  const total = toFiniteNumber(parsed.total, resources.length);
  const page = toFiniteNumber(parsed.page, 1);
  const limit = toFiniteNumber(parsed.limit, COMPANY_RESOURCE_EXPORT.PAGE_SIZE);
  const totalPages = toFiniteNumber(
    parsed.totalPages,
    Math.max(1, Math.ceil(total / Math.max(limit, 1)))
  );

  return { resources, total, page, limit, totalPages };
};

export const mapCompanyResourceToExportRow = (
  resource: CompanyResourceWithAssignee
): TCompanyResourceExportRow => ({
  [COMPANY_RESOURCE_EXPORT_COLUMNS.NAME]: resource.name,
  [COMPANY_RESOURCE_EXPORT_COLUMNS.TYPE]:
    RESOURCE_TYPE_LABELS[resource.type] ?? resource.type,
  [COMPANY_RESOURCE_EXPORT_COLUMNS.DESCRIPTION]: resource.description?.trim() || "",
  [COMPANY_RESOURCE_EXPORT_COLUMNS.ASSIGNEE_NAME]:
    resource.assignee?.full_name?.trim() || COMPANY_RESOURCE_EXPORT.UNASSIGNED_LABEL,
  [COMPANY_RESOURCE_EXPORT_COLUMNS.ASSIGNEE_EMAIL]:
    resource.assignee?.email?.trim() || "",
  [COMPANY_RESOURCE_EXPORT_COLUMNS.NOTES]: resource.notes?.trim() || "",
  [COMPANY_RESOURCE_EXPORT_COLUMNS.CREATED_AT]: formatDate(resource.created_at),
  [COMPANY_RESOURCE_EXPORT_COLUMNS.UPDATED_AT]: formatDate(resource.updated_at),
});

export const buildCompanyResourcesWorkbook = (
  resources: CompanyResourceWithAssignee[]
): Buffer => {
  const rows = resources.map(mapCompanyResourceToExportRow);
  const worksheet = XLSX.utils.json_to_sheet(rows, {
    header: Object.values(COMPANY_RESOURCE_EXPORT_COLUMNS),
  });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    COMPANY_RESOURCE_EXPORT.SHEET_NAME
  );

  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
};

export const buildCompanyResourcesExportFilename = (date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${COMPANY_RESOURCE_EXPORT.FILE_PREFIX}-${year}-${month}-${day}.xlsx`;
};

"use client";

import { useState } from "react";
import { Button } from "@heroui/button";
import { addToast } from "@heroui/toast";
import { Download } from "lucide-react";

import { COMPANY_RESOURCE_EXPORT } from "@/constants/resources";
import { describeFetchFailure, formatHttpError, readResponseBody } from "@/lib/http-error";

type TExportResourcesButtonProps = {
  search: string;
  filterType: string;
  isDisabled?: boolean;
};

const parseFilename = (contentDisposition: string | null): string => {
  if (!contentDisposition) {
    return `${COMPANY_RESOURCE_EXPORT.FILE_PREFIX}.xlsx`;
  }

  const utfMatch = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utfMatch?.[1]) {
    try {
      return decodeURIComponent(utfMatch[1]);
    } catch {
      return utfMatch[1];
    }
  }

  const asciiMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
  return asciiMatch?.[1] || `${COMPANY_RESOURCE_EXPORT.FILE_PREFIX}.xlsx`;
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const isExcelResponse = (response: Response): boolean => {
  const contentType = response.headers.get("Content-Type") ?? "";
  return (
    contentType.includes("spreadsheetml") ||
    contentType.includes("octet-stream")
  );
};

export function ExportResourcesButton({
  search,
  filterType,
  isDisabled = false,
}: TExportResourcesButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);

    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (filterType && filterType !== "all") params.set("type", filterType);

      const query = params.toString();
      const response = await fetch(
        query
          ? `/api/company-resources/export?${query}`
          : "/api/company-resources/export"
      );

      if (!response.ok || !isExcelResponse(response)) {
        const contentType = response.headers.get("Content-Type") ?? "";
        if (response.redirected || contentType.includes("text/html")) {
          addToast({
            title: "Bạn cần đăng nhập để xuất danh sách tài nguyên",
            color: "danger",
          });
          return;
        }

        const { raw } = await readResponseBody(response);
        addToast({
          title: formatHttpError(
            response.status,
            raw,
            "Không thể xuất danh sách tài nguyên"
          ),
          color: "danger",
        });
        return;
      }

      const blob = await response.blob();
      downloadBlob(blob, parseFilename(response.headers.get("Content-Disposition")));
      addToast({ title: "Đã xuất danh sách tài nguyên", color: "success" });
    } catch (error) {
      addToast({
        title: describeFetchFailure(error, "Không thể xuất danh sách tài nguyên"),
        color: "danger",
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      size="sm"
      variant="flat"
      startContent={<Download size={18} />}
      onPress={handleExport}
      isLoading={isExporting}
      isDisabled={isDisabled || isExporting}
    >
      Xuất Excel
    </Button>
  );
}

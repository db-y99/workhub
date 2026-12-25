import { NextResponse } from "next/server";

import { COMPANY_RESOURCE_EXPORT } from "@/constants/resources";
import { requireAuth } from "@/lib/api-auth";
import {
  buildCompanyResourcesExportFilename,
  buildCompanyResourcesWorkbook,
  parseCompanyResourcesListResponse,
} from "@/lib/company-resources-export";
import { createClient } from "@/lib/supabase/server";
import type { CompanyResourceWithAssignee } from "@/types/company-resource.types";

export const dynamic = "force-dynamic";

const fetchAllCompanyResources = async (
  search: string,
  type: string
): Promise<CompanyResourceWithAssignee[] | null> => {
  const supabase = await createClient();
  const resources: CompanyResourceWithAssignee[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const { data, error } = await supabase.rpc("get_company_resources", {
      p_search: search,
      p_type: type,
      p_assigned_to: "",
      p_page: page,
      p_limit: COMPANY_RESOURCE_EXPORT.PAGE_SIZE,
    });

    if (error) {
      console.error("Error calling get_company_resources RPC for export:", error);
      return null;
    }

    const parsed = parseCompanyResourcesListResponse(data);
    if (!parsed) {
      console.error("Invalid get_company_resources RPC payload for export");
      return null;
    }

    resources.push(...parsed.resources);
    totalPages = Math.max(parsed.totalPages, 1);

    if (parsed.resources.length === 0) break;
    page += 1;
  }

  return resources;
};

export async function GET(request: Request) {
  try {
    const auth = await requireAuth();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const type = searchParams.get("type") || "";

    const resources = await fetchAllCompanyResources(search, type);
    if (!resources) {
      return NextResponse.json(
        { error: "Không thể xuất danh sách tài nguyên" },
        { status: 500 }
      );
    }

    const workbook = buildCompanyResourcesWorkbook(resources);
    const filename = buildCompanyResourcesExportFilename();

    return new NextResponse(new Uint8Array(workbook), {
      status: 200,
      headers: {
        "Content-Type": COMPANY_RESOURCE_EXPORT.MIME_TYPE,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error in company-resources export API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

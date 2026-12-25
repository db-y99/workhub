import { NextRequest, NextResponse } from "next/server";

import { requireAuth } from "@/lib/api-auth";
import { cmsFetch, getCmsApiBaseUrl, getCmsApiLogin } from "@/lib/cms-api";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const apCode = req.nextUrl.searchParams.get("ap");
  const toDate =
    req.nextUrl.searchParams.get("toDate") ??
    new Date().toISOString().split("T")[0];

  if (!apCode) {
    return NextResponse.json({ error: "Thiếu mã AP" }, { status: 400 });
  }

  const cmsUrl = getCmsApiBaseUrl();
  const loginId = getCmsApiLogin();
  if (!cmsUrl) {
    return NextResponse.json({ error: "CMS_API_URL chưa được cấu hình" }, { status: 500 });
  }

  try {
    const appFilter = encodeURIComponent(JSON.stringify({ code: apCode }));
    const appUrl = `${cmsUrl}/data/Application/?sort=-id&page=-1&filter=${appFilter}&values=id,code,loanapp__code&login=${loginId}`;
    const appRes = await cmsFetch(appUrl);
    if (!appRes.ok) throw new Error(`Application API lỗi: ${appRes.status}`);
    const appData = await appRes.json();
    const app = appData?.rows[0];
    if (!app) {
      return NextResponse.json(
        { error: `Không tìm thấy mã AP: ${apCode}` },
        { status: 404 }
      );
    }

    const loanFilter = encodeURIComponent(
      JSON.stringify({ dbm_entry__date__lte: toDate, code: app.loanapp__code })
    );
    const loanUrl = `${cmsUrl}/data/Loan/?sort=-id&login=${loginId}&values=id,outstanding,prin_collected,principal,code,status&filter=${loanFilter}`;
    const loanRes = await cmsFetch(loanUrl);
    if (!loanRes.ok) throw new Error(`Loan API lỗi: ${loanRes.status}`);
    const loanData = await loanRes.json();

    return NextResponse.json({
      app: { id: app.id, code: app.code, loginId },
      loan: loanData?.rows?.[0] ?? null,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Lỗi không xác định" },
      { status: 500 }
    );
  }
}

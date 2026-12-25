import { NextResponse } from "next/server";

import { requireAuth } from "@/lib/api-auth";
import {
  cmsFetch,
  getCmsApiBaseUrl,
  sanitizeCmsFileName,
} from "@/lib/cms-api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAuth();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const fileName = sanitizeCmsFileName(searchParams.get("file"));
    if (!fileName) {
      return NextResponse.json({ error: "Tên file không hợp lệ" }, { status: 400 });
    }

    const cmsUrl = getCmsApiBaseUrl();
    if (!cmsUrl) {
      return NextResponse.json(
        { error: "CMS_API_URL chưa được cấu hình" },
        { status: 500 }
      );
    }

    const upstream = await cmsFetch(`${cmsUrl}/static/files/${fileName}`);
    if (!upstream.ok) {
      return NextResponse.json(
        { error: `CMS trả về lỗi: ${upstream.status}` },
        { status: upstream.status }
      );
    }

    const headers = new Headers();
    const contentType = upstream.headers.get("content-type");
    if (contentType) headers.set("Content-Type", contentType);
    headers.set("Cache-Control", "private, no-store");
    headers.set("X-Content-Type-Options", "nosniff");

    return new NextResponse(upstream.body, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("Error in CMS files API:", error);
    return NextResponse.json({ error: "Lỗi kết nối CMS" }, { status: 500 });
  }
}

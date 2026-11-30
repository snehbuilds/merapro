import { NextResponse, type NextRequest } from "next/server";
import { apiBaseUrl } from "@/lib/session/constants";

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const body = await request.arrayBuffer();
    const contentType = request.headers.get("content-type") ?? "application/x-www-form-urlencoded";
    const upstream = await fetch(`${apiBaseUrl()}/webhooks/meta/data-deletion`, {
      method: "POST",
      headers: { "content-type": contentType },
      body,
      cache: "no-store",
    });
    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        "content-type": upstream.headers.get("content-type") ?? "application/json",
        "cache-control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Service temporarily unavailable." },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}

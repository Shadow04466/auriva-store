import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getPendingOrderAlerts } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const alerts = await getPendingOrderAlerts();
  return NextResponse.json(alerts);
}

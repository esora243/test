import { NextResponse } from "next/server";
import { DatabaseConfigError, dbQuery, getDatabaseRuntimeEnvironment } from "@/lib/db/postgres";

export const dynamic = "force-dynamic";

const HEALTH_RESPONSE_HEADERS = { "Cache-Control": "no-store" };

function healthResponse(ok: boolean, status = 200) {
  return NextResponse.json({ ok }, { status, headers: HEALTH_RESPONSE_HEADERS });
}

export async function GET() {
  try {
    getDatabaseRuntimeEnvironment();
    await dbQuery("select id from universities limit 1");
    return healthResponse(true);
  } catch (error) {
    if (error instanceof DatabaseConfigError) {
      if (error.code === "database_config_missing" && error.deployEnv === "local") {
        return healthResponse(true);
      }
    }
    return healthResponse(false, 503);
  }
}

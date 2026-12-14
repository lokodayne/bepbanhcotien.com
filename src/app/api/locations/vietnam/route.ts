import locations from "@/data/vietnam-locations.json";
import { jsonOk } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function GET() {
  return jsonOk({ provinces: locations.provinces });
}

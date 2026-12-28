import { panelInstalable } from "@/compartido/config/manifiesto";

export const GET = () => Response.json(panelInstalable(), { headers: { "Content-Type": "application/manifest+json" } });

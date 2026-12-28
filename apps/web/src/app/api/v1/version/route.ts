export const GET = () => Response.json({ version: process.env.VERSION_WEB }, { headers: { "Cache-Control": "no-store" } });

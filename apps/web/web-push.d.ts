// La librería no trae tipos: solo lo que se usa.
declare module "web-push" {
  export function sendNotification(
    equipo: { endpoint: string; keys: { p256dh: string; auth: string } },
    mensaje: string,
    opciones: {
      vapidDetails: { subject: string; publicKey: string; privateKey: string };
      TTL: number; urgency: "high"; timeout: number;
    },
  ): Promise<{ statusCode: number }>;
}

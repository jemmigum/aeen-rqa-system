export async function sendWhatsAppMessage(phone: string, message: string) {
  console.log("SEND WA", phone, message);

  return {
    ok: true,
    provider: "mock",
  };
}
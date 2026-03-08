import "dotenv/config";
import { startBot } from "./src/integrations/whatsapp-rag";

startBot().catch((err) => {
  console.error("❌ Error iniciando bot:", err);
  process.exit(1);
});

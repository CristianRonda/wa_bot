import { describe, expect, test } from "vitest";

describe("Baileys Client", () => {
  test("debe tener métodos públicos definidos", async () => {
    const { BaileysClient } = await import("../baileys-client");
    const client = new BaileysClient();

    expect(typeof client.connect).toBe("function");
    expect(typeof client.sendText).toBe("function");
    expect(typeof client.disconnect).toBe("function");
    expect(typeof client.on).toBe("function");
  });

  test("debe implementar EventEmitter para eventos", async () => {
    const { BaileysClient } = await import("../baileys-client");
    const client = new BaileysClient();

    let eventFired = false;
    client.on("test-event", () => {
      eventFired = true;
    });

    // @ts-expect-error - privado para testing
    client.emit("test-event");
    expect(eventFired).toBe(true);
  });
});

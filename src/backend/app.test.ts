import { describe, expect, it } from "bun:test";
import { createApp } from "../../backend/src/app";

describe("Koa App", () => {
  it("should create an app instance", () => {
    const app = createApp();
    expect(app).toBeDefined();
    expect(app.callback).toBeDefined();
  });

  it("should respond to health check", async () => {
    const app = createApp();
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 4000;

    try {
      const response = await fetch(`http://localhost:${port}/health`);
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.status).toBe("ok");
    } finally {
      server.close();
    }
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";
import type { Db } from "@paperclipai/db";
import { actorMiddleware } from "../middleware/auth.js";

function createApp(resolveSession?: ReturnType<typeof vi.fn>) {
  const app = express();
  app.use(
    actorMiddleware({} as unknown as Db, {
      deploymentMode: "authenticated",
      resolveSession,
    }),
  );
  app.get("/actor", (req, res) => {
    res.status(200).json(req.actor);
  });
  return app;
}

describe("actorMiddleware", () => {
  afterEach(() => {
    delete process.env.PAPERCLIP_DISABLE_BROWSER_AUTH;
  });

  it("treats unauthenticated authenticated-mode requests as local board when browser auth is disabled", async () => {
    process.env.PAPERCLIP_DISABLE_BROWSER_AUTH = "true";
    const resolveSession = vi.fn();
    const app = createApp(resolveSession);

    const res = await request(app)
      .get("/actor")
      .set("x-paperclip-run-id", "run-123");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      type: "board",
      userId: "local-board",
      isInstanceAdmin: true,
      source: "local_implicit",
      runId: "run-123",
    });
    expect(resolveSession).not.toHaveBeenCalled();
  });

  it("keeps browser auth enabled by default in authenticated mode", async () => {
    const resolveSession = vi.fn().mockResolvedValue(null);
    const app = createApp(resolveSession);

    const res = await request(app).get("/actor");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      type: "none",
      source: "none",
    });
    expect(resolveSession).toHaveBeenCalledTimes(1);
  });
});

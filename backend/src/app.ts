import Koa from "koa";
import Router from "koa-router";

export function createApp(): Koa {
  const app = new Koa();
  const router = new Router();

  router.get("/health", (ctx) => {
    ctx.body = { status: "ok" };
  });

  app.use(router.routes());
  app.use(router.allowedMethods());

  return app;
}

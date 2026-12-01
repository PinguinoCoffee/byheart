import index from "./index.html";

const port = Number(process.env.BYHEART_PORT ?? 5173);

const server = Bun.serve({
  port,
  hostname: "127.0.0.1",
  development: true,
  routes: {
    "/": index,
    "/pdf.worker.min.mjs": () =>
      new Response(Bun.file(new URL("./public/pdf.worker.min.mjs", import.meta.url)), {
        headers: { "content-type": "text/javascript; charset=utf-8" },
      }),
  },
  fetch() {
    return new Response("Not found", { status: 404 });
  },
});

console.log(`By Heart (free edition) listening on ${server.url}`);

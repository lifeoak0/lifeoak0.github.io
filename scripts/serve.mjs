import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
const dir = path.resolve("dist"),
  port = Number(process.env.PORT || 4173);
const types = {
  html: "text/html; charset=utf-8",
  js: "text/javascript",
  json: "application/json",
  css: "text/css",
  svg: "image/svg+xml",
  png: "image/png",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  pdf: "application/pdf",
  woff2: "font/woff2",
  woff: "font/woff",
  xml: "application/xml",
  txt: "text/plain",
  ico: "image/x-icon",
};
createServer(async (req, res) => {
  try {
    let url = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (!path.extname(url)) url = path.join(url, "index.html");
    const file = path.resolve(dir, "." + url);
    if (!file.startsWith(dir + path.sep)) throw Error();
    const data = await readFile(file);
    res
      .writeHead(200, {
        "Content-Type":
          types[path.extname(file).slice(1)] || "application/octet-stream",
      })
      .end(data);
  } catch {
    res.writeHead(404).end("404");
  }
}).listen(port, "127.0.0.1", () =>
  console.log("Local: http://127.0.0.1:" + port),
);

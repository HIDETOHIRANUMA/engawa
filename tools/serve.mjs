// Serves a build the way GitHub Pages does: static files with
// Access-Control-Allow-Origin: * on every file, and no other special headers.
//
//   node tools/serve.mjs [build folder]
//
// Engawa is served at http://127.0.0.1:8080/ and the towns under http://localhost:8081/,
// as tools/build.mjs builds them by default.
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * A small static file server.
 */
class PagesServer {
  static TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".hocon": "text/plain; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".woff2": "font/woff2",
    ".txt": "text/plain; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
  };

  /**
   * :param folder: The folder to serve.
   * :param host: The host to listen on.
   * :param port: The port.
   */
  constructor(folder, host, port) {
    this.folder = folder;
    this.host = host;
    this.port = port;
  }

  /**
   * Start listening.
   */
  start() {
    createServer((request, response) => this.answer(request, response)).listen(this.port, this.host, () => {
      console.log(`Serving ${this.folder} at http://${this.host}:${this.port}/`);
    });
  }

  /**
   * Answer one request.
   *
   * :param request: The request.
   * :param response: The response.
   */
  answer(request, response) {
    const path = decodeURIComponent(new URL(request.url, "http://x").pathname);
    let file = normalize(join(this.folder, path));
    if (!file.startsWith(this.folder)) {
      response.writeHead(403).end();
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) {
      if (!path.endsWith("/")) {
        response.writeHead(301, { Location: `${path}/` }).end();
        return;
      }
      file = join(file, "index.html");
    }
    if (!existsSync(file)) {
      response.writeHead(404, { "Content-Type": "text/plain", "Access-Control-Allow-Origin": "*" }).end("Not found");
      return;
    }
    response.writeHead(200, {
      "Content-Type": PagesServer.TYPES[extname(file)] || "application/octet-stream",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-cache",
    });
    if (request.method === "HEAD") {
      response.end();
      return;
    }
    createReadStream(file).pipe(response);
  }
}

const build = process.argv[2] || join(ROOT, "dist", "local");
new PagesServer(join(build, "hub"), "127.0.0.1", 8080).start();
new PagesServer(join(build, "towns"), "127.0.0.1", 8081).start();

import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { assets } from "../app/assets.ts";
import { router } from "../app/router.ts";
import { SH_ARCHIVES } from "../app/actions/sh/data/archives.ts";
import { routes } from "../app/routes.ts";

const OUT_DIR = path.resolve(process.cwd(), "dist");
const PUBLIC_DIR = path.resolve(process.cwd(), "public");
const ORIGIN = "http://localhost";

const IMPORT_MAP_RE = /<script\s+[^>]*type="importmap"[^>]*>([\s\S]*?)<\/script>/gi;
const ASSET_REF_RE = /\/assets\/[^"'`\s),>\\]+/g;

function normalizeAssetUrl(raw: string): string {
  return raw.replaceAll("&amp;", "&").replace(/[?#].*$/, "");
}

function collectImportMapValues(map: unknown, out: string[]) {
  if (!map || typeof map !== "object") return;
  for (const value of Object.values(map)) {
    if (typeof value === "string" && value.startsWith("/assets/")) {
      out.push(normalizeAssetUrl(value));
    } else if (value && typeof value === "object") {
      collectImportMapValues(value, out);
    }
  }
}

function extractHtmlAssetRefs(html: string): string[] {
  const refs: string[] = [];

  for (const match of html.matchAll(IMPORT_MAP_RE)) {
    try {
      const json = JSON.parse(match[1] ?? "{}");
      collectImportMapValues(json, refs);
    } catch {
      // ignore malformed import map
    }
  }

  const withoutImportMaps = html.replace(IMPORT_MAP_RE, "");
  for (const raw of withoutImportMaps.match(ASSET_REF_RE) ?? []) {
    refs.push(normalizeAssetUrl(raw));
  }

  return refs;
}

function routeToFilePath(routePath: string): string {
  const clean = routePath.replace(/\/+$/, "");
  if (clean === "") return path.join(OUT_DIR, "index.html");
  return path.join(OUT_DIR, clean.slice(1), "index.html");
}

function assetToFilePath(assetUrl: string): string {
  const decoded = decodeURIComponent(assetUrl).replace(/^\/+/, "");
  return path.join(OUT_DIR, decoded);
}

async function writeResponseBody(filePath: string, body: Uint8Array) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, body);
}

function extractAssetRefs(text: string): string[] {
  const matches = text.match(ASSET_REF_RE);
  if (!matches) return [];
  return matches.map(normalizeAssetUrl);
}

async function main() {
  if (process.env.NODE_ENV !== "production") {
    throw new Error("Run build with NODE_ENV=production");
  }

  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  // Copy static files from public/
  await cp(PUBLIC_DIR, OUT_DIR, { recursive: true });

  const pagePaths = [
    routes.home.href(),
    routes.iwsp.href(),
    routes.sh.index.href(),
    ...SH_ARCHIVES.map((archive) => routes.sh.show.href({ season: archive.slug })),
  ];

  const assetQueue = new Set<string>();
  const fetchedAssets = new Set<string>();
  const importMap = new Map<string, string>();

  for (const pagePath of pagePaths) {
    const res = await router.fetch(new URL(pagePath, ORIGIN));
    if (!res.ok) {
      throw new Error(`Failed to render ${pagePath}: ${res.status} ${res.statusText}`);
    }

    const html = await res.text();
    for (const match of html.matchAll(IMPORT_MAP_RE)) {
      try {
        const json = JSON.parse(match[1] ?? "{}") as { imports?: Record<string, string> };
        if (json.imports) {
          for (const [k, v] of Object.entries(json.imports)) {
            if (k.startsWith("/assets/") && v.startsWith("/assets/")) {
              importMap.set(normalizeAssetUrl(k), normalizeAssetUrl(v));
            }
          }
        }
      } catch {
        // ignore malformed import map
      }
    }

    for (const ref of extractHtmlAssetRefs(html)) {
      assetQueue.add(importMap.get(ref) ?? ref);
    }

    const outPath = routeToFilePath(pagePath);
    await writeResponseBody(outPath, new TextEncoder().encode(html));
    console.log(`[page]  ${pagePath} -> ${path.relative(process.cwd(), outPath)}`);
  }

  while (assetQueue.size > 0) {
    const [rawUrl] = assetQueue;
    assetQueue.delete(rawUrl);
    if (!rawUrl) continue;
    const assetUrl = importMap.get(rawUrl) ?? rawUrl;
    if (fetchedAssets.has(assetUrl)) continue;
    fetchedAssets.add(assetUrl);

    const res = await router.fetch(new URL(assetUrl, ORIGIN));
    if (!res.ok) {
      throw new Error(`Failed to fetch asset ${assetUrl}: ${res.status} ${res.statusText}`);
    }

    const contentType = res.headers.get("content-type") ?? "";
    const body = new Uint8Array(await res.arrayBuffer());
    const outPath = assetToFilePath(assetUrl);
    await writeResponseBody(outPath, body);

    if (
      contentType.includes("javascript") ||
      contentType.includes("typescript") ||
      contentType.includes("text/") ||
      contentType.includes("json") ||
      assetUrl.endsWith(".js") ||
      assetUrl.endsWith(".ts") ||
      assetUrl.endsWith(".tsx")
    ) {
      const text = new TextDecoder().decode(body);
      for (const ref of extractAssetRefs(text)) {
        const resolved = importMap.get(ref) ?? ref;
        if (!fetchedAssets.has(resolved)) assetQueue.add(resolved);
      }
    }

    console.log(`[asset] ${assetUrl}`);
  }

  console.log(`\nBuild complete: ${pagePaths.length} pages, ${fetchedAssets.size} assets -> dist/`);

  // Bundle Vercel Serverless Function for /sh/live into a single ESM file
  // so app/**/*.tsx imports are pre-compiled for Node.js runtime.
  const apiOutDir = path.resolve(process.cwd(), "api");
  await mkdir(apiOutDir, { recursive: true });
  const bundleResult = await Bun.build({
    entrypoints: [path.resolve(process.cwd(), "scripts/sh-live-entry.ts")],
    outdir: apiOutDir,
    naming: "sh-live.mjs",
    target: "node",
    format: "esm",
    packages: "external",
  });
  if (!bundleResult.success) {
    for (const log of bundleResult.logs) {
      console.error(log);
    }
    throw new Error("Failed to bundle api/sh-live.mjs");
  }
  console.log("[api]   api/sh-live.mjs");
}

try {
  await main();
} finally {
  await assets.close();
}

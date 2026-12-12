// preload.ts
import { plugin } from "bun";
// import * as nodeModule from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

type ResolveContext = {
  conditions: string[];
  importAttributes: Record<string, string>;
  parentURL?: string;
};

type ResolveResult = {
  url: string;
  format?: string;
  shortCircuit?: boolean;
};

type LoadContext = {
  conditions: string[];
  format?: string | null;
  importAttributes: Record<string, string>;
};

type LoadResult = {
  format: string;
  source: string | ArrayBuffer | Uint8Array;
  shortCircuit?: boolean;
};

type Hooks = {
  resolve?: (
    specifier: string,
    context: ResolveContext,
    nextResolve: (specifier: string, context?: Partial<ResolveContext>) => ResolveResult,
  ) => ResolveResult;
  load?: (
    url: string,
    context: LoadContext,
    nextLoad: (url: string, context?: Partial<LoadContext>) => LoadResult,
  ) => LoadResult;
};

const registeredHooks: Hooks[] = [];
let isPluginInstalled = false;

function installBunPlugin() {
  if (isPluginInstalled) return;
  isPluginInstalled = true;

  plugin({
    name: "node-module-register-hooks-polyfill",
    setup(build) {
      // 1. resolve フックのチェーン処理
      build.onResolve({ filter: /.*/ }, (args) => {
        // registeredHooks が空なら何もしない
        if (!registeredHooks.some((h) => h.resolve)) return undefined;

        const parentURL = args.importer ? pathToFileURL(args.importer).href : undefined;
        const initialContext: ResolveContext = {
          conditions: ["node", "import", "bun"],
          importAttributes: {},
          parentURL,
        };

        // デフォルトの解決処理（チェーンの終端）
        const defaultResolve = (
          specifier: string,
          ctx?: Partial<ResolveContext>,
        ): ResolveResult => {
          const parentPath = ctx?.parentURL ? fileURLToPath(ctx.parentURL) : args.resolveDir;
          const resolvedPath = Bun.resolveSync(specifier, parentPath);
          return { url: pathToFileURL(resolvedPath).href };
        };

        // 後から登録されたフックから順にラップしてチェーンを構築（Node.js仕様）
        const chain = registeredHooks.reduce<
          (specifier: string, ctx?: Partial<ResolveContext>) => ResolveResult
        >((next, hook) => {
          if (!hook.resolve) return next;
          return (specifier, ctx) => {
            const mergedCtx = { ...initialContext, ...ctx };
            return hook.resolve!(specifier, mergedCtx, next);
          };
        }, defaultResolve);

        const result = chain(args.path, initialContext);

        // 仮想モジュール（file:// 以外）は独自namespaceへ逃がして onLoad で処理させる
        if (!result.url.startsWith("file://")) {
          return { path: result.url, namespace: "custom-hook" };
        }

        // 解決先が変わっていなければBunの標準解決に任せる（loadフックがある場合を除く）
        const resolvedPath = fileURLToPath(result.url);
        if (!registeredHooks.some((h) => h.load)) {
          return { path: resolvedPath };
        }
        return { path: resolvedPath, namespace: "custom-hook" };
      });

      // 2. load フックのチェーン処理
      build.onLoad({ filter: /.*/, namespace: "custom-hook" }, (args) => {
        const url = args.path.includes("://") ? args.path : pathToFileURL(args.path).href;
        const initialContext: LoadContext = {
          conditions: ["node", "import", "bun"],
          format: null,
          importAttributes: {},
        };

        // デフォルトの読み込み処理
        const defaultLoad = (targetUrl: string): LoadResult => {
          const filePath = fileURLToPath(targetUrl);
          return {
            format: "module",
            source: readFileSync(filePath, "utf8"),
          };
        };

        const chain = registeredHooks.reduce<
          (targetUrl: string, ctx?: Partial<LoadContext>) => LoadResult
        >((next, hook) => {
          if (!hook.load) return next;
          return (targetUrl, ctx) => {
            const mergedCtx = { ...initialContext, ...ctx };
            return hook.load!(targetUrl, mergedCtx, next);
          };
        }, defaultLoad);

        const result = chain(url, initialContext);
        const contents =
          typeof result.source === "string"
            ? result.source
            : new TextDecoder().decode(result.source);

        // format に応じて Bun の loader を割り当て
        const loader =
          result.format === "json"
            ? "json"
            : url.endsWith(".ts") || url.endsWith(".tsx")
              ? "ts"
              : "js";

        return { contents, loader };
      });
    },
  });
}

// node:module に registerHooks を注入（未定義の場合のみ）
const cjsModule = require("node:module");

if (typeof cjsModule.registerHooks !== "function") {
  cjsModule.registerHooks = function registerHooks(hooks: Hooks) {
    installBunPlugin();
    registeredHooks.push(hooks);
    return {
      deregister() {
        const idx = registeredHooks.indexOf(hooks);
        if (idx !== -1) registeredHooks.splice(idx, 1);
      },
    };
  };
}

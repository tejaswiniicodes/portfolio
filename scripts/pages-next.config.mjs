import { resolve } from "node:path";

export default {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_PAGES_BASE_PATH,
  trailingSlash: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  turbopack: { root: resolve(process.cwd(), "../..") },
};

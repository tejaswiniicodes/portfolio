const pagesBasePath = process.env.NEXT_PUBLIC_PAGES_BASE_PATH;

export const isPagesExport = pagesBasePath !== undefined;
export const publicPath = (path: string) => (pagesBasePath ?? "") + path;

export function publicMediaPath(id: string, mime?: string) {
  if (!isPagesExport) return "/api/v1/public/media/" + id;
  return publicPath("/media/" + id + (mime === "application/pdf" ? ".pdf" : ".webp"));
}

export const resumePath = isPagesExport ? publicPath("/resume.pdf") : "/api/v1/public/resume";

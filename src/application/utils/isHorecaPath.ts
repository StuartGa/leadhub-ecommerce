/** True for /horeca with or without trailing slash (and basename variants). */
export function isHorecaPath(pathname: string): boolean {
  const candidates = [pathname];
  if (typeof window !== "undefined") {
    candidates.push(window.location.pathname);
  }

  return candidates.some((value) => {
    const normalized = value.toLowerCase().replace(/\/+$/, "") || "/";
    return (
      normalized === "/horeca" ||
      normalized.endsWith("/horeca") ||
      normalized.includes("/horeca")
    );
  });
}

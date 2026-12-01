import { NextResponse, type NextRequest } from 'next/server';

/**
 * English lives at the root (/product/abukhalid), Arabic under /ar (/ar/product/abukhalid),
 * matching the current site. Internally every page lives under app/[locale]/.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // Maintenance mode: set MAINTENANCE=1 in the hosting environment to show the maintenance page everywhere.
  if (process.env.MAINTENANCE === '1' && !/\/maintenance$/.test(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.startsWith('/ar') ? '/ar/maintenance' : '/en/maintenance';
    return NextResponse.rewrite(url, { status: 503 });
  }
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.replace(/^\/en/, '') || '/';
    return NextResponse.redirect(url);
  }
  if (pathname === '/ar' || pathname.startsWith('/ar/')) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = `/en${pathname === '/' ? '' : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ['/((?!_next|api|fonts|logos|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)'],
};

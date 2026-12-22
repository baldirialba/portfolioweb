import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async ({ request }, next) => {
  const response = await next();
  const pathname = new URL(request.url).pathname;

  if (pathname.startsWith('/keystatic') || pathname.startsWith('/api/keystatic')) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
  }

  return response;
});

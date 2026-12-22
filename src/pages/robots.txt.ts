import type { APIRoute } from 'astro';
import { site } from '../config/site';

export const GET: APIRoute = () => {
  const lines = ['User-agent: *', site.demo ? 'Disallow: /' : 'Allow: /', 'Disallow: /admin/'];
  if (site.url && !site.demo) lines.push('', `Sitemap: ${site.url}/sitemap.xml`);
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};

import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { pages, pathOf } from '../i18n/ui';
import { getProjects } from '../lib/content';

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const GET: APIRoute = async () => {
  const projects = await getProjects();
  const entries = [
    ...pages.map((page) => ({ pt: pathOf('pt', page), en: pathOf('en', page), priority: page === 'home' ? '1.0' : '0.8' })),
    ...projects.map((p) => ({ pt: pathOf('pt', 'portfolio', p.id), en: pathOf('en', 'portfolio', p.id), priority: '0.7' })),
  ];
  const loc = (path: string) => escape(site.url + path);
  const body = entries
    .flatMap((entry) =>
      (['pt', 'en'] as const).map(
        (lang) => `  <url>
    <loc>${loc(entry[lang])}</loc>
    <xhtml:link rel="alternate" hreflang="pt-BR" href="${loc(entry.pt)}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${loc(entry.en)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${loc(entry.pt)}"/>
    <priority>${entry.priority}</priority>
  </url>`,
      ),
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};

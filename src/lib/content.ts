import { getCollection } from 'astro:content';
import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

export async function getProjects() {
  const all = await getCollection('projects', ({ data }) => !data.draft);
  return all.sort((a, b) => a.data.order - b.data.order || b.data.year - a.data.year);
}

/** Os trabalhos da página inicial; sem nenhum marcado, os primeiros da lista. */
export async function getFeatured(limit: number) {
  const all = await getProjects();
  const featured = all.filter((p) => p.data.featured);
  return (featured.length ? featured : all).slice(0, limit);
}

export async function getExperiments() {
  const all = await getCollection('experiments', ({ data }) => !data.draft);
  return all.sort((a, b) => a.data.order - b.data.order);
}

/** URL otimizada (WebP) de uma imagem, sem ampliar além do original. */
export async function imageUrl(src: ImageMetadata, width: number) {
  const out = await getImage({ src, width: Math.min(width, src.width), format: 'webp' });
  return out.src;
}

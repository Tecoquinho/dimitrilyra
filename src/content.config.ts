import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Texto em dois idiomas. Sem "en", o site em inglês mostra o português.
const text = z.object({ pt: z.string(), en: z.string().optional() });
const folderId = ({ entry }: { entry: string }) => entry.split('/')[0]!;

const projects = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/projects', generateId: folderId }),
  schema: ({ image }) =>
    z.object({
      title: text,
      category: z.string(), // um dos ids de src/data/config.json
      year: z.number(),
      order: z.number().default(100),
      featured: z.boolean().default(false),
      draft: z.boolean().default(false),
      demo: z.boolean().default(false),
      client: z.union([z.string(), text]).optional(),
      format: z.string().default('16:9'),
      cover: image(),
      reference: image().optional(),
      gallery: z.array(image()).default([]),
      video: z.string().optional(), // trabalhos antigos: um só vídeo
      videos: z.array(z.object({ title: z.string().optional(), url: z.string() })).default([]),
      hideTools: z.boolean().default(false),
      scene: text,
      line: text,
      description: text,
      role: text,
      tools: z.array(z.string()).default([]),
      credits: z.array(z.object({ role: text, name: z.union([z.string(), text]) })).default([]),
    }),
});

const experiments = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/experiments', generateId: folderId }),
  schema: ({ image }) =>
    z.object({
      title: text,
      date: z.string(),
      order: z.number().default(100),
      draft: z.boolean().default(false),
      cover: image(),
      note: text,
    }),
});

export const collections = { projects, experiments };

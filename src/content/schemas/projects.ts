// OWNED BY: projects worker. Schema for src/content/projects/*.yaml.
import { z } from 'astro/zod';
import type { SchemaContext } from 'astro:content';
import { SERVICE_SLUGS } from '../../consts';

export const projectsSchema = ({ image }: SchemaContext) =>
  z.object({
    service: z.enum(SERVICE_SLUGS),
    number: z.number().int().positive(),
    city: z.string(),
    state: z.string().default('Virginia'),
    title: z.string(),
    description: z.string().optional(),
    cover: image(),
    slides: z.array(
      z.discriminatedUnion('type', [
        z.object({ type: z.literal('compare'), before: image(), after: image() }),
        z.object({ type: z.literal('image'), img: image() }),
      ]),
    ),
  });

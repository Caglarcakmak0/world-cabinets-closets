// OWNED BY: pages worker. Schema for src/content/services/*.
// Fields holding markup (h1, sub, paragraphs, pills, features, cta text) are
// trusted HTML snippets copied 1:1 from the legacy pages and rendered with set:html.
import { z } from 'astro/zod';
import type { SchemaContext } from 'astro:content';
import { SERVICE_SLUGS } from '../../consts';

export const servicesSchema = ({ image: _image }: SchemaContext) =>
  z.object({
    slug: z.enum(SERVICE_SLUGS),
    /** Breadcrumb label. */
    name: z.string(),
    title: z.string(),
    description: z.string(),
    /** Absolute path of the share image. */
    ogImage: z.string(),
    ogImageAlt: z.string(),
    /** Name used in the Service JSON-LD node. */
    serviceName: z.string(),
    areaServed: z.string(),
    hero: z.object({
      /** Path under /assets/ without extension (.jpg/.webp/-mobile-hero.webp variants exist). */
      image: z.string(),
      h1: z.string(),
      sub: z.string(),
      cta: z.string(),
    }),
    intro: z.object({
      eyebrow: z.string(),
      h2: z.string(),
      paragraphs: z.array(z.string()).min(1),
      pills: z.array(z.string()).length(4).optional(),
      /** Label of the navy button shown instead of pills (basement). */
      cta: z.string().optional(),
      image: z.object({
        base: z.string(),
        alt: z.string(),
        width: z.number(),
        height: z.number(),
      }),
    }),
    difference: z
      .object({
        eyebrow: z.string(),
        h2: z.string(),
        features: z.array(z.object({ title: z.string(), text: z.string() })).length(4),
      })
      .optional(),
    cta: z.object({
      image: z.string(),
      h2: z.string(),
      text: z.string(),
      button: z.string(),
    }),
  });

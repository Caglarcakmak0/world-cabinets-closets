import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { servicesSchema } from './content/schemas/services';
import { projectsSchema } from './content/schemas/projects';

const services = defineCollection({
  loader: glob({ pattern: '**/*.{md,yaml}', base: './src/content/services' }),
  schema: servicesSchema,
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/projects' }),
  schema: projectsSchema,
});

export const collections = { services, projects };

import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { ADDRESS, BUSINESS_NAME, PHONE_DISPLAY, SERVICES, SITE_URL } from '../consts';

export const GET: APIRoute = async () => {
  const services = await getCollection('services');
  const lines = [
    `# ${BUSINESS_NAME}`,
    '',
    '> A Fairfax, Virginia home remodeling and custom cabinetry business serving Fairfax and Northern Virginia.',
    '',
    `Base URL: ${SITE_URL}/`,
    '',
    `Showroom: ${ADDRESS.street}, ${ADDRESS.city}, ${ADDRESS.region} ${ADDRESS.postalCode}, USA. Telephone: ${PHONE_DISPLAY}. See the contact page for current hours and consultation details.`,
    '',
    '## About and planning',
    '',
    `- [Home](${SITE_URL}/): Overview of remodeling and custom storage services.`,
    `- [About](${SITE_URL}/about/): Business background and approach.`,
    `- [Portfolio](${SITE_URL}/portfolio/): Browse completed project galleries by service.`,
    `- [Our Process](${SITE_URL}/process/): Consultation, design, estimate, selection and installation.`,
    `- [Contact](${SITE_URL}/contact/): Showroom address, directions, hours and consultation form.`,
    '',
    '## Services',
    '',
    ...SERVICES.map((service) => {
      const entry = services.find((item) => item.data.slug === service.slug);
      if (!entry) throw new Error(`Missing public service: ${service.slug}`);
      return `- [${service.name}](${SITE_URL}/${service.slug}/): ${entry.data.description}`;
    }),
    '',
  ];
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};

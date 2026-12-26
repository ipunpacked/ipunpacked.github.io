// Astro settings for IP Unpacked.
// The site lives on GitHub Pages at the address below (organisation "ipunpacked").
// To move to a custom domain later: change `site` here, and the same address in public/robots.txt and scripts/.
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://ipunpacked.github.io',
  // Every page URL ends with "/" (e.g. /live/), matching the sitemap in the blueprint.
  trailingSlash: 'always',
  output: 'static',
});

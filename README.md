Muhammad Hadi Yusufali

Personal website built with Vite, React, TypeScript, shadcn-style owned components, Pages CMS, and GitHub Pages.

## Portfolio

Run `npm ci` and `npm run dev` with Node 24.20.0 to preview the site at [localhost:5174](http://localhost:5174/).

Edit the introduction, photo order and selected work in Pages CMS under Site settings or in `content/site.json`. Use the final part of a public archive or writing URL as the project slug. The build skips unlisted and withdrawn entries. Use a published clip’s poster as the cover for inline playback. For a group of three screenshots, set the cover to the middle image and add the left and right images under Optional screenshots. Run `npm run content:build` after editing content locally.

To check the production pages, run `npm run build` and `npm run preview -- --port 5213`. With that preview running, `npm run test:portfolio` checks the first screen, project links, navigation, and the version served without JavaScript in Chrome.

To create a photography gallery or add photos to one, double-click `Add Photos.command`. See [photo publishing instructions](docs/add-photography.md).

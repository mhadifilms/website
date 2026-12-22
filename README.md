Muhammad Hadi Yusufali

Personal website built with Vite, React, TypeScript, shadcn-style owned components, Pages CMS, and GitHub Pages.

## Portfolio

Run `npm ci` and `npm run dev` with Node 24.20.0 to preview the site at [localhost:5174](http://localhost:5174/).

Edit the introduction, shots and selected work in Pages CMS under Site settings or in `content/site.json`. Use the final part of a public archive URL as the project slug. For a highlight outside the archive, like a website or the Substack, leave the slug empty and add a link instead. The build skips unlisted entries. The introduction is one paragraph split into phrases, and each phrase has a shot that plays with it. Shots are silent 1200×808 mp4 loops of a few seconds in `public/media/clips`, each with a jpg of the same name beside it as its still. A selected work entry can have a `clip` too. Without one, its cover shows on the Macintosh. Run `npm run content:build` after editing content locally.

To check the production pages, run `npm run build` and `npm run preview -- --port 5213`. With that preview running, `npm run test:portfolio` checks the first screen, project links, navigation, and the version served without JavaScript in Chrome.

To create a photography gallery or add photos to one, double-click `Add Photos.command`. See [photo publishing instructions](docs/add-photography.md).

## Writing

Writing lives on [Substack](https://mhadimedia.substack.com). The archive lists each post and links to it there, and older links to writing on this site redirect to the same post (see `content/writing-redirects.json`). The site used to publish its own copies of posts from a private writing desk. That system is kept in Git history under the `archive/native-publishing` tag.

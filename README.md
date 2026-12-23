Muhammad Hadi Yusufali

Personal website built with Vite, React, TypeScript, shadcn-style owned components, Pages CMS, and GitHub Pages.

## Portfolio

Run `npm ci` and `npm run dev` with Node 24.20.0 to preview the site at [localhost:5174](http://localhost:5174/).

Edit the introduction, the story and the selected work in Pages CMS under Site settings or in `content/site.json`. Run `npm run content:build` after editing content locally.

- The story is split into pieces that join into one text. A piece with an archive slug becomes a link, and its photo drops onto the pile when those words are typed.
- Each project hangs from the string as the object named in `form`. The objects live in `src/components/things.tsx`, and the ones that show pictures take them from `images`.
- Use the final part of a public archive URL as the slug. For a highlight outside the archive, like a website, leave the slug empty and add a link instead. The build skips unlisted entries.

`src/lib/opening.ts` runs the opening scroll and `src/lib/line.ts` is the string. Anyone who asks for less motion, or whose screen is under 540px tall, gets the same content as plain sections.

To check the production pages, run `npm run build` and `npm run preview -- --port 5213`. With that preview running, `npm run test:portfolio` checks the opening, project links, navigation and the version served without JavaScript in Chrome.

To create a photography gallery or add photos to one, double-click `Add Photos.command`. See [photo publishing instructions](docs/add-photography.md).

## Writing

Writing lives on [Substack](https://mhadimedia.substack.com). The archive lists each post and links to it there, and older links to writing on this site redirect to the same post (see `content/writing-redirects.json`). The site used to publish its own copies of posts from a private writing desk. That system is kept in Git history under the `archive/native-publishing` tag.

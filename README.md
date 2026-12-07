# Rana Elsharkawy — site

Static page for GitHub Pages. No build step, no dependencies.

## Publish

1. Put `index.html`, `site.css`, `photo.css`, `main.js`, `studio.html`, `studio.css`, `studio.js`, the `work/` folder and this file at the root of the repository.
2. In the repository: Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. The site appears at `https://<username>.github.io/<repository>/` within a minute or two.

`index.html` is the home page, so the site opens with no extra configuration. Everything is relative; moving the files into a subfolder or a custom domain keeps working.

## Edit

All text is in `index.html` and `studio.html`. Colours and type are the custom properties at the top of `site.css` and `studio.css`.

Contact address: ranaelsharkawy180@gmail.com (three `mailto:` links in `index.html`).

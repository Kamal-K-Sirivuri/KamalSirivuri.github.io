# Kamal K Sirivuri — personal website

A personal website with an Apple-inspired design, a main image that zooms as you scroll, a separate Research page, and a form editor. It runs on GitHub Pages without packages or a build step.

The initial name, affiliation, and email use the Google Site you provided: https://sites.google.com/view/s-kamal-krishnam-raju/home . Review these details before publishing. Add your actual research projects and publications through the editor.

## Try the website

Open **portfolio-preview.html** in your browser. Click **Research** to open its separate page view. The offline preview uses `?page=research` for this; the published site uses `research.html`.

The main image zooms in as you scroll down and zooms back out as you scroll up. Your browser's reduced-motion setting disables that effect. To use your own image, open **Edit this site → Profile → Upload the main image**.

## Publish on GitHub

1. Sign in to your existing GitHub account and create a new public repository named `YOUR-USERNAME.github.io`, replacing `YOUR-USERNAME` with your actual GitHub username in lowercase. Public repositories work with GitHub Free. Use a new repository to avoid replacing an existing project.
2. Unzip the download. Open the `portfolio` folder inside it.
3. In GitHub, select **Add file → Upload files**. Upload the files inside that folder to the repository root, including `index.html`, `research.html`, `content.json`, `styles.css`, `research.css`, `app.js`, `editor.css`, and `editor.js`. Include `.nojekyll` if your file picker shows it. This plain HTML project also works without that optional file.
4. Commit the files to `main`. If a pull request is required, merge it into `main` after review.
5. Open **Settings → Pages**. Choose **Deploy from a branch**, then **main** and **/(root)**, and click **Save**.
6. GitHub will show the live website address when publishing finishes. With the repository name above, your free address is `https://YOUR-USERNAME.github.io/`. No domain purchase is needed. If that repository already exists, use a new name such as `my-portfolio` instead; its address will be `https://YOUR-USERNAME.github.io/my-portfolio/`.

The README and offline preview are optional uploads. The live website reads its content from `content.json`.

## Use your own domain (optional)

The free `github.io` address is enough to launch. To use a domain you own, such as `www.your-domain.com`:

1. Verify the domain under your GitHub account’s **Settings → Pages**, following GitHub’s verification instructions.
2. Open the website repository’s **Settings → Pages → Custom domain**. Enter your domain and save it before changing DNS.
3. In your domain provider’s DNS settings, add a **CNAME** record with name `www` and target `YOUR-USERNAME.github.io`. Use the hostname only, without `https://` or a folder path.
4. To serve the root domain as well, add these **A** records for `@`:

| Type | Name | Value |
| --- | --- | --- |
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |

5. Allow up to 24 hours for DNS changes. In GitHub Pages settings, enable **Enforce HTTPS** when it becomes available.

Follow the current [custom domain guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) and [verification instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages) when connecting a domain. Changing this domain does not change how you update your content.

## Update the website whenever you want

1. Open your live website and select **Edit this site** in the footer.
2. Edit your content in one of the tabs below.
3. Select **Preview changes** to check it, then **Download content.json**.
4. Open the GitHub repository and select **Add file → Upload files**.
5. Upload the downloaded file at the root, replacing the previous `content.json`. Keep the filename exactly `content.json`, even if your browser adds `(1)` to the download.
6. Commit to the publishing branch, or merge the required pull request. GitHub Pages will republish the website. Refresh after the deployment finishes.

You can repeat these steps at any time. Editing and previewing affect only your browser until you upload and commit the updated file. The editor requires no password because it cannot publish; repository access controls who can publish changes.

## Editor tabs

| Tab | What you can change |
| --- | --- |
| Profile | Name, headline, about text, location, email, GitHub link, avatar, and the main zooming image |
| Navigation | Menu headings, their destination links, and whether each opens in a new tab |
| Research | Research topics, publications, summaries, links, and cover images on the Research page |
| Projects | Homepage showcase cards, descriptions, covers, and links |
| Updates | Dated news and notes |
| Files & links | PDFs, résumés, documents, and other useful links |

## Make a heading open another page or website

Open **Edit this site → Navigation → Add menu heading**. Enter the heading name and its destination, for example:

| Heading | Destination |
| --- | --- |
| Home | `index.html` |
| Research | `research.html` |
| About | `index.html#about` |
| Contact | `index.html#contact` |
| Another website | Its full `https://...` URL |

Tick **Open in a new tab** if you want to keep your portfolio open when someone follows the link. Preview, download, and upload `content.json` to publish these menu changes. You can have up to eight menu headings. Links can point to pages that exist in this repository or to existing external websites.

## Images, files, and drafts

- Upload JPG, PNG, WebP, or GIF images up to 3 MiB each. Main-image uploads replace the decorative sculpture.
- Upload PDFs up to 5 MiB, or paste a file URL. Embedded files are included in `content.json` so you only need to replace that one file.
- Keep the full content file under 15 million characters. For larger assets, upload them to an `uploads` folder in GitHub and use a path such as `uploads/resume.pdf` in the editor. Use filenames without spaces.
- **Save draft** keeps changes in this browser. Large images may exceed browser storage; downloading the content file is the most reliable way to keep your work.
- Home and Research share the saved draft. To preview the draft on another page, open the editor on that page and select **Preview changes**.
- Use **Import content.json** to load an earlier downloaded version. **Restore published content** clears the local draft and returns to the content loaded when you opened the page.
- The offline preview has a built-in copy of the current content. To preview a later JSON file, import it in the editor. The published website reads the separate JSON file directly.
- Anything you publish is public, including uploaded documents and the email you choose to display.

## Local development (optional)

From this folder, run:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. Use a web server for `index.html`; the standalone preview can be opened directly by double-clicking.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Home page |
| `research.html` | Separate Research page |
| `content.json` | Your profile, menu links, research, projects, updates, and resources |
| `styles.css`, `research.css` | Public design and scroll-zoom layout |
| `app.js` | Loads, validates, and displays content and links |
| `editor.js`, `editor.css` | Form editor, local drafts, and exports |
| `.nojekyll` | Static-file publishing marker |
| `portfolio-preview.html` | Self-contained offline preview of both pages |

No third-party scripts, trackers, web fonts, GitHub tokens, or packages are required. External images load only if you add their URLs. Content is plain text; HTML and Markdown are not executed.

GitHub documentation: [publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [creating a Pages site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site), [uploading files](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository).

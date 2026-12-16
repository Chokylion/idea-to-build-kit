# Publishing a film on GitHub so it plays in the browser

Ask the owner before anything becomes public. A repository that shows company screens or a floor plan is the owner's decision, made after being told what is visible.

## Why a player page
- A `<video>` tag in a README is removed by GitHub.
- The file page of an MP4 only offers a download, and the raw link downloads too.
- What works: **GitHub Pages** (needs a public repository on a free account) with a small `index.html`, or an attachment of 10 MB or less dragged into a README.

## Recipe (as used for `Chokylion/mh-wafersort-video`)
1. **Web copies** small enough to commit (about 34 MB for five minutes), with the index at the front so they start at once:
   ```sh
   ffmpeg -y -i IN.mp4 -c:v libx264 -preset slow -tune animation -b:v 760k -g 120 -pass 1 -an -f null /dev/null
   ffmpeg -y -i IN.mp4 -c:v libx264 -preset slow -tune animation -b:v 760k -g 120 -pass 2 -c:a aac -b:a 128k -movflags +faststart film-voice.mp4
   ```
   The same for the version without narration (`film-music.mp4`).
2. **`index.html`** in the repository root: a `<video controls>` on the web copy, a poster frame, a button per scene that sets `video.currentTime` (scene starts come from `timeline.json`), and a switch between the two versions. No caption track when the subtitles are already in the picture.
3. **Pages**: Settings → Pages → deploy from the `main` branch, root folder.
4. **Full quality** goes to a release (`gh release create v6 <files>`), not into the repository.
5. **Check it live**: fetch the page and the MP4 with a `Range` header from Node; expect `206` and `content-type: video/mp4`. Then open the page and press play.

After a new cut or a re-dub: encode the web copies again, replace the two files, update the scene starts in `index.html`, push, add a release.

## What never goes into a public repository
Raw screenshots, the deck, data files with lot, tester or staff names, the floor plan, the student ID. The film's own frames are fine once the owner has agreed to publish the film.

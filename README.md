# ASCII Motion — Video to ASCII Converter

Turn a video into animated ASCII art directly in your browser. Upload a clip, adjust character density and output width, preview the effect, and export a WebM video.

## Features

- Drag & drop or browse for a video
- ASCII live preview
- Adjustable character width and density
- Classic white, terminal green, amber, or original-color rendering
- Brightness inversion
- Preview play / pause and seek
- WebM export using the browser's Canvas + MediaRecorder APIs
- Responsive dark UI
- Client-side processing: the video is not sent to a server

## Run locally

No build tools or dependencies required.

1. Download or clone this repository.
2. Open `index.html` in a modern browser (Chrome or Edge recommended).

For best compatibility, use a local development server:

### Python
```bash
python -m http.server 8000
```
Then visit `http://localhost:8000`.

### VS Code
Install the Live Server extension, right-click `index.html`, and choose **Open with Live Server**.

## Deploy on GitHub Pages

1. Create a GitHub repository and upload `index.html`, `style.css`, `script.js`, and `README.md`.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select `main` and `/ (root)`, then save.
5. Wait for GitHub Pages to publish your site.

## How it works

1. The hidden HTML video element plays the source clip.
2. JavaScript draws each source frame onto a small processing canvas.
3. Pixel brightness is calculated using a weighted grayscale formula.
4. Each brightness value maps to a character from the selected character set.
5. The ASCII frame is drawn onto the visible output canvas.
6. Canvas `captureStream()` and `MediaRecorder` record the canvas animation as WebM.

## Notes / limitations

- Export is video-only by default; source audio is not included.
- Export support depends on browser support for `MediaRecorder` and WebM.
- Large or long clips may use substantial CPU and memory. Short clips are recommended.
- Video format support depends on the browser's codecs. MP4 (H.264) and WebM are usually the safest choices in current Chrome / Edge.
- The page uses Google Fonts for styling; the app logic itself has no third-party JavaScript dependencies.

## Suggested repository description

**Convert videos into animated ASCII art in your browser. Live preview, customizable characters, and WebM export — no upload, no coding.**

## License

MIT — add a `LICENSE` file if you want to distribute this project under the MIT License.

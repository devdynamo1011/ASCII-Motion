(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const videoInput = $("videoInput");
  const dropzone = $("dropzone");
  const video = $("sourceVideo");
  const canvas = $("asciiCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const frameCanvas = $("frameCanvas");
  const frameCtx = frameCanvas.getContext("2d", { willReadFrequently: true });
  const widthRange = $("widthRange");
  const densityRange = $("densityRange");
  const fpsSelect = $("fpsSelect");
  const colorSelect = $("colorSelect");
  const invertToggle = $("invertToggle");
  const aspectToggle = $("aspectToggle");
  const exportBtn = $("exportBtn");
  const playBtn = $("playBtn");
  const pauseBtn = $("pauseBtn");
  const seekRange = $("seekRange");
  const fileInfo = $("fileInfo");
  const previewStatus = $("previewStatus");
  const emptyState = $("emptyState");
  const exportProgress = $("exportProgress");
  const progressText = $("progressText");
  const progressPercent = $("progressPercent");
  const progressBar = $("progressBar");
  const currentTime = $("currentTime");
  const durationTime = $("durationTime");

  const CHARSETS = [
    " .",
    " .:-",
    " .,:;+=*#%@",
    " .'`^\",:;Il!i><~+_-?][}{1)(|\\/*tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
    " ░▒▓█"
  ];
  let videoURL = null;
  let loaded = false;
  let renderLoop = false;
  let lastRender = 0;
  let lastPreviewTime = -1;
  let exporting = false;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "00:00";
    const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
    const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  }

  function updateControls() {
    $("widthValue").textContent = `${widthRange.value} chars`;
    const labels = ["Very low", "Low", "Medium", "High", "Max"];
    $("densityValue").textContent = labels[Number(densityRange.value)];
    if (loaded) renderFrame();
  }

  function fitDimensions() {
    const outputWidth = Number(widthRange.value);
    const sourceW = video.videoWidth || 16;
    const sourceH = video.videoHeight || 9;
    // Monospace glyphs are roughly twice as tall as they are wide.
    const correction = aspectToggle.checked ? 0.48 : 1;
    const outputHeight = Math.max(1, Math.round(outputWidth * sourceH / sourceW * correction));
    return { width: outputWidth, height: outputHeight };
  }

  function getColor() {
    switch (colorSelect.value) {
      case "green": return "#9bff6b";
      case "amber": return "#ffc66d";
      case "color": return null;
      default: return "#e7edf4";
    }
  }

  function renderFrame() {
    if (!loaded || !video.videoWidth || video.readyState < 2) return;
    const { width, height } = fitDimensions();
    frameCanvas.width = width;
    frameCanvas.height = height;
    frameCtx.drawImage(video, 0, 0, width, height);
    const image = frameCtx.getImageData(0, 0, width, height);
    const data = image.data;
    const charset = CHARSETS[Number(densityRange.value)];
    const colored = colorSelect.value === "color";

    canvas.width = width * 8;
    canvas.height = height * 13;
    ctx.fillStyle = "#05070a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = "13px 'Courier New', monospace";
    ctx.textBaseline = "top";

    const cellW = canvas.width / width;
    const cellH = canvas.height / height;
    const color = getColor();

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        let brightness = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        if (invertToggle.checked) brightness = 1 - brightness;
        const charIndex = Math.min(charset.length - 1, Math.floor(brightness * charset.length));
        const char = charset[charIndex];
        if (colored) {
          ctx.fillStyle = `rgb(${r},${g},${b})`;
        } else {
          ctx.fillStyle = color;
        }
        ctx.fillText(char, x * cellW, y * cellH);
      }
    }
  }

  function previewTick(timestamp) {
    if (!renderLoop) return;
    const interval = 1000 / Math.max(12, Number(fpsSelect.value));
    if (timestamp - lastRender >= interval && Math.abs(video.currentTime - lastPreviewTime) > 0.0001) {
      lastRender = timestamp;
      lastPreviewTime = video.currentTime;
      renderFrame();
      currentTime.textContent = formatTime(video.currentTime);
      if (video.duration) seekRange.value = Math.round(video.currentTime / video.duration * 1000);
    }
    requestAnimationFrame(previewTick);
  }

  function startPreviewLoop() {
    if (!renderLoop) {
      renderLoop = true;
      requestAnimationFrame(previewTick);
    }
  }

  function stopPreviewLoop() {
    renderLoop = false;
  }

  function loadVideo(file) {
    if (!file || !file.type.startsWith("video/")) {
      alert("Please choose a video file.");
      return;
    }
    if (videoURL) URL.revokeObjectURL(videoURL);
    videoURL = URL.createObjectURL(file);
    video.src = videoURL;
    video.load();
    fileInfo.textContent = `${file.name} · ${(file.size / (1024 * 1024)).toFixed(1)} MB`;
    previewStatus.innerHTML = '<span class="status-dot"></span> Loading video…';
  }

  video.addEventListener("loadedmetadata", () => {
    loaded = true;
    emptyState.hidden = true;
    canvas.hidden = false;
    exportBtn.disabled = false;
    playBtn.disabled = false;
    pauseBtn.disabled = false;
    seekRange.disabled = false;
    durationTime.textContent = formatTime(video.duration);
    previewStatus.innerHTML = '<span class="status-dot"></span> Video ready';
    renderFrame();
    startPreviewLoop();
  });

  video.addEventListener("error", () => {
    previewStatus.textContent = "Could not load this video";
    alert("This video format may not be supported by your browser. Try MP4 (H.264) or WebM.");
  });

  videoInput.addEventListener("change", () => loadVideo(videoInput.files[0]));
  ["dragenter", "dragover"].forEach(type => dropzone.addEventListener(type, e => {
    e.preventDefault(); dropzone.classList.add("dragover");
  }));
  ["dragleave", "drop"].forEach(type => dropzone.addEventListener(type, e => {
    e.preventDefault(); dropzone.classList.remove("dragover");
  }));
  dropzone.addEventListener("drop", e => loadVideo(e.dataTransfer.files[0]));

  [widthRange, densityRange, colorSelect, invertToggle, aspectToggle].forEach(el => {
    el.addEventListener("input", updateControls);
    el.addEventListener("change", updateControls);
  });
  fpsSelect.addEventListener("change", () => { if (loaded) renderFrame(); });

  playBtn.addEventListener("click", async () => {
    if (!loaded) return;
    if (video.ended) video.currentTime = 0;
    try { await video.play(); startPreviewLoop(); } catch (err) { console.warn(err); }
  });
  pauseBtn.addEventListener("click", () => video.pause());
  video.addEventListener("pause", () => { previewStatus.innerHTML = '<span class="status-dot"></span> Paused'; renderFrame(); });
  video.addEventListener("play", () => { previewStatus.innerHTML = '<span class="status-dot"></span> Playing ASCII preview'; });
  video.addEventListener("seeked", () => { lastPreviewTime = -1; renderFrame(); });
  seekRange.addEventListener("input", () => {
    if (loaded && video.duration) {
      video.currentTime = Number(seekRange.value) / 1000 * video.duration;
      renderFrame();
    }
  });

  exportBtn.addEventListener("click", async () => {
    if (!loaded || exporting) return;
    if (!("MediaRecorder" in window) || !canvas.captureStream) {
      alert("Video export is not supported in this browser. Try the latest Chrome or Edge.");
      return;
    }

    exporting = true;
    exportBtn.disabled = true;
    exportProgress.hidden = false;
    progressText.textContent = "Preparing export…";
    progressPercent.textContent = "0%";
    progressBar.style.width = "0%";

    const originalTime = video.currentTime;
    const wasPlaying = !video.paused;
    video.pause();

    const fps = Number(fpsSelect.value);
    const stream = canvas.captureStream(fps);
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    let recorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 });
    } catch (err) {
      recorder = new MediaRecorder(stream);
    }
    const chunks = [];
    recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    const done = new Promise((resolve, reject) => {
      recorder.onstop = resolve;
      recorder.onerror = e => reject(e.error || new Error("Recording failed"));
    });

    try {
      video.currentTime = 0;
      await new Promise(resolve => {
        if (video.readyState >= 2) resolve();
        else video.addEventListener("seeked", resolve, { once: true });
      });
      renderFrame();
      recorder.start(250);
      progressText.textContent = "Rendering ASCII video…";
      const start = performance.now();
      const duration = video.duration || 0;
      let nextFrame = start;
      while (video.currentTime < duration && !video.ended) {
        const now = performance.now();
        if (now >= nextFrame) {
          renderFrame();
          nextFrame += 1000 / fps;
          const pct = duration ? Math.min(99, Math.floor(video.currentTime / duration * 100)) : 0;
          progressPercent.textContent = `${pct}%`;
          progressBar.style.width = `${pct}%`;
        }
        await new Promise(resolve => setTimeout(resolve, 5));
        if (video.paused) {
          // Keep source playback advancing independently of the preview controls.
          await video.play().catch(() => {});
        }
      }
      renderFrame();
      await new Promise(resolve => setTimeout(resolve, 300));
      recorder.stop();
      await done;
      stream.getTracks().forEach(track => track.stop());

      const blob = new Blob(chunks, { type: "video/webm" });
      const downloadURL = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadURL;
      a.download = "ascii-motion-export.webm";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(downloadURL), 30_000);

      progressText.textContent = "Export complete!";
      progressPercent.textContent = "100%";
      progressBar.style.width = "100%";
    } catch (err) {
      console.error(err);
      progressText.textContent = "Export failed";
      alert("Export failed. Try a shorter video or lower ASCII width / FPS.");
    } finally {
      video.pause();
      video.currentTime = originalTime;
      renderFrame();
      if (wasPlaying) video.play().catch(() => {});
      exporting = false;
      exportBtn.disabled = false;
    }
  });

  updateControls();
})();

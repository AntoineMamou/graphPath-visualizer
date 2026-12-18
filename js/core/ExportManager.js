// javascript/core/ExportManager.js

export class ExportManager {
  // Détecte le SVG actuellement affiché à l'écran
  static getActiveSvg() {
    // Cherche tous les SVG dans les sections actives
    const svgs = document.querySelectorAll("svg");
    for (let svg of svgs) {
      // Vérifie si le SVG est visible dans le DOM (offsetParent est undefined sur SVGElement)
      const rect = svg.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return svg;
      }
    }
    return null;
  }

  static collectPageCss() {
    let cssContent = "";
    for (let sheet of document.styleSheets) {
      try {
        for (let rule of sheet.cssRules) {
          cssContent += rule.cssText + "\n";
        }
      } catch {
        // Ignore les feuilles de style externes non accessibles (ex: Google Fonts)
      }
    }
    return cssContent;
  }

  static getContentBoundingBox(svg, margin = 40) {
    const viewport = svg.querySelector('[id$="-viewport"], #viewport, #ds-viewport');
    const target = viewport || svg;
    const fallbackWidth = svg.clientWidth || 800;
    const fallbackHeight = svg.clientHeight || 600;

    try {
      const bbox = target.getBBox();
      if (bbox && bbox.width > 0 && bbox.height > 0) {
        return {
          x: bbox.x - margin,
          y: bbox.y - margin,
          width: bbox.width + margin * 2,
          height: bbox.height + margin * 2,
          resetViewportTransform: Boolean(viewport),
        };
      }
    } catch {
      // Fallback if SVG is not renderable for getBBox
    }

    return {
      x: 0,
      y: 0,
      width: fallbackWidth,
      height: fallbackHeight,
      resetViewportTransform: false,
    };
  }

  static prepareExportSvg(svg, margin = 40, fixedBox = null) {
    const box = fixedBox || this.getContentBoundingBox(svg, margin);
    const svgClone = svg.cloneNode(true);

    if (box.resetViewportTransform) {
      const clonedViewport = svgClone.querySelector('[id$="-viewport"], #viewport, #ds-viewport');
      if (clonedViewport) {
        clonedViewport.removeAttribute("transform");
      }
    }

    // Remove empty canvas hint if present in cloned export
    svgClone.querySelectorAll(".canvas-empty-hint").forEach((el) => el.remove());

    svgClone.setAttribute("viewBox", `${box.x} ${box.y} ${box.width} ${box.height}`);
    svgClone.setAttribute("width", String(Math.ceil(box.width)));
    svgClone.setAttribute("height", String(Math.ceil(box.height)));
    svgClone.style.width = "";
    svgClone.style.height = "";
    svgClone.style.backgroundImage = "none";
    svgClone.style.backgroundColor = "white";

    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = this.collectPageCss();
    svgClone.prepend(style);

    return {
      svgClone,
      width: Math.ceil(box.width),
      height: Math.ceil(box.height),
    };
  }

  static async exportPNG() {
    const svg = this.getActiveSvg();
    if (!svg) return;

    const { svgClone, width, height } = this.prepareExportSvg(svg, 40);
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgClone);

    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext("2d");

      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const pngUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = pngUrl;
      link.download = "algoquest-export.png";
      link.click();

      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  static exportSVG() {
    const svg = this.getActiveSvg();
    if (!svg) return;

    const { svgClone } = this.prepareExportSvg(svg, 40);
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgClone);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "algoquest-export.svg";
    link.click();
    URL.revokeObjectURL(url);
  }

  static async drawSvgToCanvas(svgElement, ctx, width, height, fixedBox = null) {
    return new Promise((resolve, reject) => {
      const { svgClone } = this.prepareExportSvg(svgElement, 40, fixedBox);
      const serializer = new XMLSerializer();
      const source = serializer.serializeToString(svgClone);
      const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);

      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };
      img.src = url;
    });
  }

  static getAnimationFrames(player) {
    if (player?.animation && Array.isArray(player.animation.frames)) {
      return player.animation.frames;
    }
    if (Array.isArray(player?.history)) {
      return player.history;
    }
    return [];
  }

  static getFrameDelayMs(player) {
    const speed = player?.speedSlider ? parseFloat(player.speedSlider.value) || 1 : 1;
    const base = player?.baseSpeedMs || 800;
    return Math.max(150, Math.round(base / speed));
  }

  static pickVideoFormat() {
    if (typeof MediaRecorder === "undefined") return null;
    const candidates = [
      { mimeType: "video/mp4;codecs=avc1", ext: "mp4" },
      { mimeType: "video/mp4", ext: "mp4" },
      { mimeType: "video/webm;codecs=vp9", ext: "webm" },
      { mimeType: "video/webm;codecs=vp8", ext: "webm" },
      { mimeType: "video/webm", ext: "webm" },
    ];
    return (
      candidates.find((c) => MediaRecorder.isTypeSupported(c.mimeType)) || {
        mimeType: "",
        ext: "webm",
      }
    );
  }

  static setAnimationExportState(busy, format = null, statusHtml = null) {
    const map = {
      gif: ["hud-btn-export-gif", "btn-export-gif"],
      mp4: ["hud-btn-export-mp4", "btn-export-mp4"],
    };

    if (!this._originalButtonHtml) {
      this._originalButtonHtml = {};
    }

    Object.entries(map).forEach(([fmt, ids]) => {
      ids.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (!this._originalButtonHtml[id]) {
          this._originalButtonHtml[id] = el.innerHTML;
        }
        if ("disabled" in el) {
          el.disabled = busy;
        }
        if (busy && fmt === format && statusHtml) {
          el.innerHTML = statusHtml;
        } else if (!busy) {
          el.innerHTML = this._originalButtonHtml[id];
        }
      });
    });
  }

  static triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  static async exportVideo(player) {
    if (this._isExporting) return;

    const frames = this.getAnimationFrames(player);
    if (frames.length === 0) {
      alert("Run an algorithm first to generate an animation to export.");
      return;
    }

    const svg = this.getActiveSvg();
    if (!svg) {
      alert("No active canvas available for export.");
      return;
    }

    const formatInfo = this.pickVideoFormat();
    if (!formatInfo) {
      alert("Video recording (MediaRecorder) is not supported in this browser.");
      return;
    }

    this._isExporting = true;
    const prevIndex = typeof player.currentIndex === "number" ? player.currentIndex : -1;
    if (typeof player.pause === "function") player.pause();

    try {
      const fixedBox = this.getContentBoundingBox(svg, 40);
      const scale = Math.min(2, 1400 / Math.max(fixedBox.width, fixedBox.height, 1));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(2, Math.ceil(fixedBox.width * scale));
      canvas.height = Math.max(2, Math.ceil(fixedBox.height * scale));
      // Even dimensions improve H.264/VP9 compatibility
      if (canvas.width % 2 !== 0) canvas.width += 1;
      if (canvas.height % 2 !== 0) canvas.height += 1;
      const ctx = canvas.getContext("2d");

      const stream = canvas.captureStream(30);
      const videoTrack = stream.getVideoTracks()[0];
      const recorderOptions = formatInfo.mimeType ? { mimeType: formatInfo.mimeType } : {};
      const recorder = new MediaRecorder(stream, recorderOptions);
      const chunks = [];

      const stoppedPromise = new Promise((resolve, reject) => {
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        recorder.onstop = () => resolve();
        recorder.onerror = (err) => reject(err);
      });

      const frameDelay = this.getFrameDelayMs(player);

      // Draw frame 0 before starting recorder so the stream has an initial image
      player.goToStep(0);
      await new Promise((resolve) => setTimeout(resolve, 40));
      let currentImg = await this.drawSvgToCanvas(svg, ctx, canvas.width, canvas.height, fixedBox);

      recorder.start(100);

      for (let i = 0; i < frames.length; i++) {
        this.setAnimationExportState(
          true,
          "mp4",
          `<i class="fa-solid fa-spinner fa-spin"></i> ${i + 1}/${frames.length}`
        );

        if (i > 0) {
          player.goToStep(i);
          await new Promise((resolve) => setTimeout(resolve, 40));
          currentImg = await this.drawSvgToCanvas(svg, ctx, canvas.width, canvas.height, fixedBox);
        }

        // Hold frame for frameDelay while nudging canvas stream so muxer keeps full timing
        const slices = Math.max(1, Math.round(frameDelay / 120));
        const sliceMs = Math.round(frameDelay / slices);
        for (let s = 0; s < slices; s++) {
          ctx.drawImage(currentImg, 0, 0, canvas.width, canvas.height);
          if (videoTrack && typeof videoTrack.requestFrame === "function") {
            videoTrack.requestFrame();
          }
          await new Promise((resolve) => setTimeout(resolve, sliceMs));
        }
      }

      recorder.stop();
      await stoppedPromise;

      const blobType = formatInfo.mimeType || "video/webm";
      const blob = new Blob(chunks, { type: blobType });
      this.triggerDownload(blob, `algovizor-animation.${formatInfo.ext}`);
    } catch (error) {
      console.error("Erreur lors de l'export vidéo:", error);
      alert("Video export failed. Check the browser console for details.");
    } finally {
      this._isExporting = false;
      this.setAnimationExportState(false);
      player.goToStep(prevIndex >= 0 ? prevIndex : frames.length - 1);
    }
  }

  static async exportGIF(player) {
    if (this._isExporting) return;

    const frames = this.getAnimationFrames(player);
    if (frames.length === 0) {
      alert("Run an algorithm first to generate an animation to export.");
      return;
    }

    const svgElement = this.getActiveSvg();
    if (!svgElement) {
      alert("No active canvas available for export.");
      return;
    }

    const GIF = window.GIF || window.gif;
    if (!GIF) {
      alert("GIF library is not loaded.");
      return;
    }

    this._isExporting = true;
    const prevIndex = typeof player.currentIndex === "number" ? player.currentIndex : -1;
    if (typeof player.pause === "function") player.pause();

    let workerUrl = null;

    try {
      this.setAnimationExportState(
        true,
        "gif",
        '<i class="fa-solid fa-spinner fa-spin"></i> Init...'
      );

      const fixedBox = this.getContentBoundingBox(svgElement, 40);
      const scale = Math.min(2, Math.max(1, 1200 / Math.max(fixedBox.width, fixedBox.height, 1)));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(2, Math.ceil(fixedBox.width * scale));
      canvas.height = Math.max(2, Math.ceil(fixedBox.height * scale));
      const ctx = canvas.getContext("2d");

      const workerResp = await fetch(
        "https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.worker.js"
      );
      if (!workerResp.ok) {
        throw new Error(`Unable to fetch gif.worker.js (${workerResp.status})`);
      }
      const workerCode = await workerResp.text();
      const workerBlob = new Blob([workerCode], { type: "application/javascript" });
      workerUrl = URL.createObjectURL(workerBlob);

      const gif = new GIF({
        workers: 2,
        quality: 10,
        width: canvas.width,
        height: canvas.height,
        workerScript: workerUrl,
        background: "#ffffff",
      });

      const frameDelay = this.getFrameDelayMs(player);

      for (let i = 0; i < frames.length; i++) {
        this.setAnimationExportState(
          true,
          "gif",
          `<i class="fa-solid fa-spinner fa-spin"></i> ${i + 1}/${frames.length}`
        );
        player.goToStep(i);
        await new Promise((resolve) => setTimeout(resolve, 40));
        await this.drawSvgToCanvas(svgElement, ctx, canvas.width, canvas.height, fixedBox);
        gif.addFrame(canvas, { copy: true, delay: frameDelay });
      }

      const blob = await new Promise((resolve, reject) => {
        gif.on("progress", (ratio) => {
          const pct = Math.round(ratio * 100);
          this.setAnimationExportState(
            true,
            "gif",
            `<i class="fa-solid fa-spinner fa-spin"></i> ${pct}%`
          );
        });
        gif.on("finished", (finishedBlob) => resolve(finishedBlob));
        gif.on("abort", () => reject(new Error("GIF rendering aborted")));
        gif.render();
      });

      this.triggerDownload(blob, "algovizor-animation.gif");
    } catch (error) {
      console.error("Erreur lors de l'export GIF:", error);
      alert("GIF export failed. Check the browser console for details.");
    } finally {
      if (workerUrl) URL.revokeObjectURL(workerUrl);
      this._isExporting = false;
      this.setAnimationExportState(false);
      player.goToStep(prevIndex >= 0 ? prevIndex : frames.length - 1);
    }
  }
}

window.ExportManager = ExportManager;

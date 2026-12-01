const root = document.querySelector<HTMLElement>("#tool-form");
if (root) {
  const slug = root.dataset.tool ?? "";
  const input = document.querySelector<HTMLTextAreaElement>("#tool-input")!;
  const output = document.querySelector<HTMLTextAreaElement>("#tool-output")!;
  const status = document.querySelector<HTMLElement>("#tool-status")!;
  const meta = document.querySelector<HTMLElement>("#result-meta")!;
  const extra = document.querySelector<HTMLElement>("#extra-fields")!;
  const run = document.querySelector<HTMLButtonElement>("#run-tool")!;
  const copy = document.querySelector<HTMLButtonElement>("#copy-result")!;
  const download = document.querySelector<HTMLButtonElement>("#download-result")!;
  const reset = document.querySelector<HTMLButtonElement>("#reset-tool")!;
  let downloadBlob: Blob | null = null;
  let typingStarted = 0;

  const setStatus = (message: string, error = false) => {
    status.textContent = message;
    status.className = `text-xs mt-4 ${error ? "text-red-600" : "text-slate-500"}`;
  };
  const clearResult = () => {
    output.value = "";
    meta.textContent = "No result";
    downloadBlob = null;
    delete download.dataset.filename;
    document.querySelector("#qr-preview")?.replaceChildren();
    const preview = document.querySelector<HTMLElement>("#markdown-preview");
    if (preview) {
      preview.replaceChildren();
      preview.classList.add("hidden");
    }
  };
  const setResult = (value: string, label = "Result ready") => {
    output.value = value;
    meta.textContent = label;
    downloadBlob = new Blob([value], { type: "text/plain;charset=utf-8" });
    const preview = document.querySelector<HTMLElement>("#markdown-preview");
    if (slug === "markdown-editor" && preview) {
      renderMarkdownPreview(input.value, preview);
      preview.classList.remove("hidden");
    }
    setStatus("Completed successfully.");
  };
  const renderMarkdownPreview = (source: string, target: HTMLElement) => {
    target.replaceChildren();
    const appendInline = (parent: HTMLElement, text: string) => {
      const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
      let cursor = 0;
      for (const match of text.matchAll(pattern)) {
        const index = match.index ?? 0;
        if (index > cursor) parent.append(document.createTextNode(text.slice(cursor, index)));
        const token = match[0];
        const node = document.createElement(token.startsWith("**") ? "strong" : "em");
        node.textContent = token.startsWith("**") ? token.slice(2, -2) : token.slice(1, -1);
        parent.append(node);
        cursor = index + token.length;
      }
      if (cursor < text.length) parent.append(document.createTextNode(text.slice(cursor)));
    };
    for (const line of source.split(/\r?\n/)) {
      const heading = /^(#{1,2})\s+(.*)$/.exec(line);
      const element = document.createElement(heading ? (heading[1].length === 1 ? "h1" : "h2") : line.startsWith("- ") ? "p" : "p");
      if (heading) appendInline(element, heading[2]);
      else if (line.startsWith("- ")) { element.textContent = "• " + line.slice(2); }
      else appendInline(element, line);
      target.append(element);
    }
  };
  const field = (id: string, label: string, value: string, type = "text") => {
    const wrap = document.createElement("label");
    wrap.className = "block text-xs font-semibold text-slate-600";
    const title = document.createElement("span");
    title.textContent = label;
    const control = document.createElement("input");
    control.id = id;
    control.type = type;
    control.value = value;
    control.className = "mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-400";
    wrap.append(title, control);
    extra.append(wrap);
  };
  const textareaField = (id: string, label: string, value: string) => {
    const wrap = document.createElement("label");
    wrap.className = "block text-xs font-semibold text-slate-600";
    const title = document.createElement("span");
    title.textContent = label;
    const control = document.createElement("textarea");
    control.id = id;
    control.rows = 5;
    control.value = value;
    control.className = "mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-400";
    wrap.append(title, control);
    extra.append(wrap);
  };
  const get = (id: string) => document.querySelector<HTMLInputElement>(`#${id}`)?.value ?? "";
  const selectField = (id: string, label: string, options: {label:string;value:string}[]) => {
    const wrap=document.createElement("label");wrap.className="block text-xs font-semibold text-slate-600";
    const title=document.createElement("span");title.textContent=label;wrap.append(title);
    const select=document.createElement("select");select.id=id;select.className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-400";
    for(const option of options){const item=document.createElement("option");item.value=option.value;item.textContent=option.label;select.append(item);}
    wrap.append(select);extra.append(wrap);
  };

  const fileField = (accept: string, multiple = false) => {
    const wrap = document.createElement("label");
    wrap.className = "block text-xs font-semibold text-slate-600 sm:col-span-2";
    const title = document.createElement("span");
    title.textContent = multiple ? "Choose files" : "Choose a file";
    const picker = document.createElement("input");
    picker.id = "file-input";
    picker.type = "file";
    picker.accept = accept;
    picker.multiple = multiple;
    picker.className = "mt-2 block w-full rounded-xl border border-slate-200 bg-white p-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-blue-700";
    wrap.append(title, picker);
    extra.prepend(wrap);
  };

  const fileOnlyTools = ["image-compressor","image-converter","image-cropper","image-resizer","images-to-pdf","pdf-to-images","video-thumbnail-maker","video-metadata-viewer","video-trimmer","video-compressor","video-resizer","video-to-gif","audio-to-wav","audio-trimmer","mp4-to-mp3","audio-format-converter"];
  if (fileOnlyTools.includes(slug)) {
    input.classList.add("hidden");
    document.querySelector("#input-label")?.classList.add("hidden");
  }

  if (["image-compressor","image-converter","image-cropper","image-resizer"].includes(slug)) {
    fileField("image/*");
    if (slug === "image-compressor") field("image-quality","Compression quality (0.1–1)","0.82","number");
    if (slug === "image-converter") selectField("image-format","Output format",[
      {label:"PNG",value:"image/png"},{label:"JPEG",value:"image/jpeg"},{label:"WebP",value:"image/webp"}
    ]);
    if (slug === "image-resizer" || slug === "image-cropper") {
      field("image-width","Output width (px)","0","number");
      field("image-height","Output height (px)","0","number");
    }
  }
  if (slug === "images-to-pdf") fileField("image/png,image/jpeg", true);
  if (slug === "pdf-to-images") fileField("application/pdf,.pdf");
  if (["video-thumbnail-maker","video-metadata-viewer","video-trimmer","video-compressor","video-resizer","video-to-gif"].includes(slug)) fileField("video/*,.mp4,.m4v,.mov,.webm,.mkv");
  if (slug === "video-thumbnail-maker") field("thumbnail-time","Frame timestamp (seconds)","1","number");
  if (slug === "video-trimmer") { field("video-start","Start time (seconds)","0","number"); field("video-end","End time (seconds)","0","number"); }
  if (slug === "video-compressor") selectField("video-bitrate","Target video bitrate",[{label:"1 Mbps · Smallest",value:"1000000"},{label:"2 Mbps · Balanced",value:"2000000"},{label:"4 Mbps · High",value:"4000000"},{label:"8 Mbps · Very high",value:"8000000"}]);
  if (slug === "video-resizer") selectField("video-width","Output width",[{label:"1280 px · HD",value:"1280"},{label:"854 px · SD",value:"854"},{label:"640 px · Small",value:"640"}]);
  if (slug === "video-to-gif") { field("gif-start","Start time (seconds)","0","number"); field("gif-duration","GIF duration (1–10 seconds)","3","number"); selectField("gif-width","GIF width",[{label:"320 px · Smaller file",value:"320"},{label:"480 px · Better detail",value:"480"}]); }
  if (slug === "audio-to-wav" || slug === "audio-trimmer") fileField("audio/*");
  if (slug === "audio-format-converter") {
    fileField("video/*,audio/*,.mp4,.m4v,.mov,.webm,.mkv,.mp3,.m4a,.wav,.aac,.flac,.ogg,.opus");
    selectField("audio-output-format", "Output format", [
      { label: "MP3", value: "mp3" }, { label: "M4A (AAC)", value: "m4a" },
      { label: "WAV (PCM)", value: "wav" }, { label: "OGG (Opus)", value: "ogg" }, { label: "FLAC (lossless)", value: "flac" }
    ]);
    selectField("audio-bitrate", "Audio quality (compressed formats)", [
      { label: "128 kbps · Smaller file", value: "128" }, { label: "192 kbps · Balanced", value: "192" },
      { label: "256 kbps · High quality", value: "256" }, { label: "320 kbps · Highest bitrate", value: "320" }
    ]);
  }
  if (slug === "mp4-to-mp3") {
    fileField("video/mp4,video/quicktime,video/webm,video/x-m4v,audio/*,.mp4,.m4v,.mov,.webm,.mkv,.mp3,.m4a,.wav,.aac,.flac");
    selectField("mp3-bitrate", "MP3 audio quality", [
      { label: "96 kbps · Smaller file", value: "96" },
      { label: "128 kbps · Standard", value: "128" },
      { label: "192 kbps · Balanced", value: "192" },
      { label: "256 kbps · High quality", value: "256" },
      { label: "320 kbps · Highest bitrate", value: "320" }
    ]);
  }
  if (slug === "audio-trimmer") { field("audio-start","Start time (seconds)","0","number"); field("audio-end","End time (seconds)","0","number"); }
  if (slug === "direct-media-downloader") { document.querySelector("#input-label")!.textContent = "Direct media file URL"; input.placeholder = "https://example.com/video.mp4"; }
  const escapeHtml = (s: string) => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] ?? c));
  const words = (s: string) => s.trim() ? s.trim().match(/\S+/gu) ?? [] : [];
  const parseCsv = (source: string): string[][] => {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = "";
    let quoted = false;
    const csv = source.replace(/^\uFEFF/, "");
    for (let i = 0; i < csv.length; i++) {
      const char = csv[i];
      if (char === '"' && (quoted || cell.length === 0)) {
        if (quoted && csv[i + 1] === '"' ) { cell += '"' ; i++; }
        else quoted = !quoted;
      } else if (char === "," && !quoted) {
        row.push(cell); cell = "";
      } else if ((char === "\n" || char === "\r") && !quoted) {
        if (char === "\r" && csv[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else { cell += char; }
    }
    if (quoted) throw new Error("CSV contains an unclosed quoted field.");
    if (cell.length || row.length || rows.length === 0) { row.push(cell); rows.push(row); }
    return rows;
  };
  const scriptIntegrity: Record<string, string> = {
    "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js": "sha512-CNgIRecGo7nphbeZ04Sc13ka07paqdeTu0WR1IM4kNcpmBAUSHSQX0FslNhTDadL4O5SAGapGt4FodqL8My0mA==",
  };
  const loadScript = (src: string) => new Promise<void>((resolve,reject) => {
    const integrity = scriptIntegrity[src];
    if (!integrity) { reject(new Error("This external library is not approved.")); return; }
    const existing=document.querySelector<HTMLScriptElement>('script[src="' + src + '"]');
    if(existing){ if(existing.dataset.loaded==="true" && existing.integrity===integrity)resolve(); else {existing.addEventListener("load",()=>resolve(),{once:true});existing.addEventListener("error",()=>reject(new Error("A required library could not be securely loaded.")),{once:true});} return;}
    const script=document.createElement("script");
    script.src=src;script.integrity=integrity;script.crossOrigin="anonymous";script.referrerPolicy="no-referrer";script.async=true;
    script.onload=()=>{script.dataset.loaded="true";resolve();};
    script.onerror=()=>reject(new Error("A required library failed its integrity check or could not be loaded."));
    document.head.append(script);
  });
  const downloadFile = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const textTools = new Set([
    "case-converter", "lorem-ipsum-generator", "text-diff-checker",
    "number-system-converter", "bmi-calculator", "percentage-calculator",
    "keyword-density-checker", "age-calculator", "password-generator", "qr-generator",
    "html-formatter", "css-formatter", "meta-tag-generator", "robots-txt-generator", "color-contrast-checker"
  ]);

  if (textTools.has(slug)) {
    if (slug === "case-converter") selectField("case-mode","Conversion",[{label:"UPPERCASE",value:"UPPERCASE"},{label:"lowercase",value:"lowercase"},{label:"Title Case",value:"Title Case"},{label:"Sentence case",value:"Sentence case"}]);
    if (slug === "lorem-ipsum-generator") { input.placeholder = "Optional: enter number of paragraphs (default 3)"; document.querySelector("#input-label")!.textContent = "Paragraph count (optional)"; }
    if (slug === "text-diff-checker") textareaField("compare-text","Second text to compare","");
    if (slug === "number-system-converter") { field("from-base","From base","10","number"); field("to-base","To base","2","number"); }
    if (slug === "bmi-calculator") { field("weight-kg","Weight (kg)","70","number"); field("height-cm","Height (cm)","175","number"); }
    if (slug === "percentage-calculator") { field("percent-value","Percentage","15","number"); field("percent-total","Number","200","number"); }
    if (slug === "keyword-density-checker") field("keyword","Keyword to analyze","","text");
    if (slug === "age-calculator") { input.classList.add("hidden"); field("dob","Date of birth","","date"); }
    if (slug === "password-generator") { field("pass-length","Password length","20","number"); }
    if (slug === "qr-generator") input.placeholder = "Enter a URL or text to encode as a QR code.";
    if (slug === "html-formatter") input.placeholder = "Paste HTML markup to format...";
    if (slug === "css-formatter") input.placeholder = "Paste CSS rules to format...";
    if (["html-formatter", "css-formatter", "meta-tag-generator", "robots-txt-generator"].includes(slug)) {
      input.classList.add("font-mono");
      output.classList.add("font-mono");
    }
    if (slug === "meta-tag-generator") {
      document.querySelector("#input-label")!.textContent = "Page title";
      input.placeholder = "Example: Free Online HTML Formatter | Toolora";
      field("meta-description", "Meta description", "", "text");
      field("meta-url", "Canonical page URL", "", "url");
      field("meta-image", "Social preview image URL (optional)", "", "url");
    }
    if (slug === "robots-txt-generator") {
      document.querySelector("#input-label")!.textContent = "Disallow paths (one per line)";
      input.placeholder = "Example:\n/private/\n/admin/";
      field("sitemap-url", "Public sitemap URL (optional)", "", "url");
    }
    if (slug === "color-contrast-checker") {
      document.querySelector("#input-label")!.textContent = "Foreground text color (HEX)";
      input.placeholder = "#1F2937";
      field("contrast-background", "Background color (HEX)", "#FFFFFF");
    }
  }

  const runText = () => {
    const value = input.value;
    switch (slug) {




      case "html-formatter": {
        if (value.length > 200000) throw new Error("HTML input is limited to 200,000 characters.");
        const voidTags = new Set(["area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"]);
        const rawTags = new Set(["pre","textarea","script","style"]);
        const tokens: Array<{ kind: "tag" | "text"; value: string; name?: string; closing?: boolean; void?: boolean }> = [];
        const isTagStart = (index:number) => {
          const next = value[index + 1] ?? "";
          return next === "/" || next === "!" || next === "?" || /[a-z]/i.test(next);
        };
        let cursor = 0;
        while (cursor < value.length) {
          if (value.startsWith("<!--", cursor)) {
            const close = value.indexOf("-->", cursor + 4);
            const finish = close < 0 ? value.length : close + 3;
            tokens.push({ kind: "tag", value: value.slice(cursor, finish), name: "", closing: false, void: true });
            cursor = finish;
            continue;
          }
          if (value[cursor] === "<" && isTagStart(cursor)) {
            let quote = "", finish = cursor + 1;
            for (; finish < value.length; finish++) {
              const char = value[finish];
              if (quote) { if (char === quote) quote = ""; continue; }
              if (char === '"' || char === "'") { quote = char; continue; }
              if (char === ">") break;
            }
            if (finish >= value.length) {
              tokens.push({ kind: "text", value: value.slice(cursor) });
              break;
            }
            const tag = value.slice(cursor, finish + 1);
            const inner = tag.slice(1, -1).trim();
            const closing = inner.startsWith("/");
            const content = closing ? inner.slice(1).trimStart() : inner;
            const name = content.match(/^[A-Za-z][A-Za-z0-9:-]*/)?.[0].toLowerCase() ?? "";
            const selfClosing = inner.endsWith("/");
            const special = tag.startsWith("<!") || tag.startsWith("<?");
            tokens.push({ kind: "tag", value: tag, name, closing, void: selfClosing || voidTags.has(name) || special });
            cursor = finish + 1;
            if (!closing && !selfClosing && rawTags.has(name)) {
              const lower = value.toLowerCase();
              const closeAt = lower.indexOf("</" + name, cursor);
              if (closeAt >= 0) {
                const afterName = lower[closeAt + name.length + 2] ?? "";
                if (afterName === ">" || afterName === " " || afterName === "\n" || afterName === "\t" || afterName === "\r") {
                  if (closeAt > cursor) tokens.push({ kind: "text", value: value.slice(cursor, closeAt) });
                  cursor = closeAt;
                }
              } else if (cursor < value.length) {
                tokens.push({ kind: "text", value: value.slice(cursor) });
                cursor = value.length;
              }
            }
            continue;
          }
          let finish = cursor + 1;
          while (finish < value.length && !(value[finish] === "<" && isTagStart(finish))) finish++;
          tokens.push({ kind: "text", value: value.slice(cursor, finish) });
          cursor = finish;
        }
        const lines: string[] = [];
        const pad = (depth:number) => "  ".repeat(Math.max(0, depth));
        let depth = 0;
        for (let index = 0; index < tokens.length; index++) {
          const token = tokens[index];
          if (token.kind === "text") {
            const text = token.value.trim();
            if (text) lines.push(pad(depth) + text);
            continue;
          }
          if (token.closing) {
            depth = Math.max(0, depth - 1);
            lines.push(pad(depth) + token.value);
            continue;
          }
          const next = tokens[index + 1], after = tokens[index + 2];
          if (!token.void && token.name && next?.kind === "text" && next.value.trim() && after?.kind === "tag" && after.closing && after.name === token.name) {
            lines.push(pad(depth) + token.value + next.value.trim() + after.value);
            index += 2;
            continue;
          }
          lines.push(pad(depth) + token.value);
          if (!token.void) depth++;
        }
        return setResult(lines.join("\n"), "Formatted HTML");
      }
      case "css-formatter": {
        if (value.length > 200000) throw new Error("CSS input is limited to 200,000 characters.");
        let result = "", token = "", indent = 0, quote = "", escaped = false, comment = false, parens = 0;
        const pad = () => "  ".repeat(Math.max(0, indent));
        const colonStartsSelector = (start:number) => {
          let quoteAhead = "", escapedAhead = false, commentAhead = false, depthAhead = 0;
          for (let j = start + 1; j < value.length; j++) {
            const current = value[j], next = value[j + 1] ?? "";
            if (commentAhead) { if (current === "*" && next === "/") { j++; commentAhead = false; } continue; }
            if (quoteAhead) { if (escapedAhead) escapedAhead = false; else if (current === "\\") escapedAhead = true; else if (current === quoteAhead) quoteAhead = ""; continue; }
            if (current === "/" && next === "*") { commentAhead = true; j++; continue; }
            if (current === "'" || current === '"') { quoteAhead = current; continue; }
            if (current === "(") depthAhead++;
            if (current === ")") depthAhead = Math.max(0, depthAhead - 1);
            if (depthAhead === 0 && current === "{") return true;
            if (depthAhead === 0 && (current === ";" || current === "}")) return false;
          }
          return false;
        };
        const flush = () => { const part = token.trim(); if (part) { result += pad() + part; token = ""; } else token = ""; };
        for (let i = 0; i < value.length; i++) {
          const ch = value[i], next = value[i + 1] ?? "";
          if (comment) { token += ch; if (ch === "*" && next === "/") { token += "/"; i++; comment = false; } continue; }
          if (quote) { token += ch; if (escaped) escaped = false; else if (ch === "\\") escaped = true; else if (ch === quote) quote = ""; continue; }
          if (ch === "/" && next === "*") { token += "/*"; i++; comment = true; continue; }
          if (ch === '"' || ch === "'") { token += ch; quote = ch; continue; }
          if (ch === "(") parens++;
          if (ch === ")") parens = Math.max(0, parens - 1);
          if (parens === 0 && ch === "{") { flush(); result = result.trimEnd() + " {\n"; indent++; }
          else if (parens === 0 && ch === "}") { if (indent === 0) throw new Error("Unexpected closing brace."); if (token.trim() && !token.trimEnd().endsWith(";")) token = token.trimEnd() + ";"; flush(); result = result.trimEnd() + "\n"; indent--; result += pad() + "}\n"; }
          else if (parens === 0 && ch === ";") { token = token.trimEnd() + ";"; flush(); result += "\n"; }
          else if (parens === 0 && ch === ":" && indent > 0 && /^[\w-]+$/.test(token.trim()) && !colonStartsSelector(i)) token = token.trimEnd() + ": ";
          else if (ch === "\n" || ch === "\r" || ch === "\t" || ch === " ") { if (token && !token.endsWith(" ")) token += " "; }
          else token += ch;
        }
        flush();
        const formatted = result.split("\n").map((line) => line.trimEnd()).filter((line, index, rows) => line || rows[index - 1]).join("\n").trim();
        if (!formatted) throw new Error("Enter CSS rules to format.");
        if (quote || comment || parens !== 0 || indent !== 0) throw new Error("The CSS appears to contain an unfinished string, comment, parenthesis or block.");
        return setResult(formatted, "Formatted CSS");
      }
      case "meta-tag-generator": {
        const title = value.trim(), description = get("meta-description").trim(), pageUrl = get("meta-url").trim(), imageUrl = get("meta-image").trim();
        if (!title || title.length > 120) throw new Error("Enter a page title between 1 and 120 characters.");
        if (!description || description.length > 320) throw new Error("Enter a useful meta description between 1 and 320 characters.");
        const safeUrl = (raw:string, label:string) => { if (!raw) return ""; let parsed:URL; try { parsed = new URL(raw); } catch { throw new Error(label + " must be a complete HTTPS URL."); } if (parsed.protocol !== "https:" || parsed.username || parsed.password) throw new Error(label + " must be a complete HTTPS URL."); return parsed.href; };
        const canonical = safeUrl(pageUrl, "Canonical URL");
        if (!canonical) throw new Error("Enter the canonical page URL.");
        const image = safeUrl(imageUrl, "Social image URL");
        const esc = (text:string) => text.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
        const tags = [
          "<title>" + esc(title) + "</title>",
          '<meta name="description" content="' + esc(description) + '">',
          '<link rel="canonical" href="' + esc(canonical) + '">',
          '<meta property="og:type" content="website">',
          '<meta property="og:title" content="' + esc(title) + '">',
          '<meta property="og:description" content="' + esc(description) + '">',
          '<meta property="og:url" content="' + esc(canonical) + '">',
          '<meta name="twitter:card" content="' + (image ? "summary_large_image" : "summary") + '">',
          ...(image ? ['<meta property="og:image" content="' + esc(image) + '">'] : [])
        ];
        return setResult(tags.join("\n"), "SEO metadata generated");
      }
      case "robots-txt-generator": {
        const sitemap = get("sitemap-url").trim();
        const paths = value.split(/\r?\n/).map((path) => path.trim()).filter(Boolean);
        if (paths.some((path) => !path.startsWith("/") || path.startsWith("//") || /[\s#]/.test(path))) throw new Error("Each disallowed path must start with / and contain no spaces or # characters.");
        if (sitemap) { let parsed:URL; try { parsed = new URL(sitemap); } catch { throw new Error("Sitemap must be a complete HTTPS URL."); } if (parsed.protocol !== "https:" || parsed.username || parsed.password) throw new Error("Sitemap must be a complete HTTPS URL."); }
        const lines = ["User-agent: *", "Allow: /", ...paths.map((path) => "Disallow: " + path), ...(sitemap ? ["", "Sitemap: " + new URL(sitemap).href] : [])];
        return setResult(lines.join("\n"), "robots.txt generated");
      }
      case "color-contrast-checker": {
        const parse = (raw:string, label:string) => { const hex = raw.trim().replace(/^#/,""); if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) throw new Error(label + " must be a 3- or 6-digit HEX color."); const full = hex.length === 3 ? [...hex].map((part) => part + part).join("") : hex; return [0,2,4].map((offset) => parseInt(full.slice(offset,offset+2),16)); };
        const luminance = (rgb:number[]) => rgb.map((channel) => { const value = channel / 255; return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4; }).reduce((sum, value, index) => sum + value * [0.2126,0.7152,0.0722][index],0);
        const foreground = parse(value, "Foreground"), background = parse(document.querySelector<HTMLInputElement>("#contrast-background")?.value || "#FFFFFF", "Background");
        const l1 = luminance(foreground), l2 = luminance(background), ratio = (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
        const aa = ratio >= 4.5, aaLarge = ratio >= 3, aaa = ratio >= 7, aaaLarge = ratio >= 4.5;
        return setResult("Contrast ratio: " + ratio.toFixed(2) + ":1\nWCAG AA normal text (4.5:1): " + (aa ? "PASS" : "FAIL") + "\nWCAG AA large text (3:1): " + (aaLarge ? "PASS" : "FAIL") + "\nWCAG AAA normal text (7:1): " + (aaa ? "PASS" : "FAIL") + "\nWCAG AAA large text (4.5:1): " + (aaaLarge ? "PASS" : "FAIL") + "\n\nLarge text means at least 18 pt regular or 14 pt bold under WCAG definitions.");
      }
      case "case-converter": {
        const mode = get("case-mode");
        const result = mode === "UPPERCASE" ? value.toUpperCase() : mode === "lowercase" ? value.toLowerCase() : mode === "Title Case" ? value.toLowerCase().replace(/\b\p{L}/gu, c => c.toUpperCase()) : value.toLowerCase().replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu, c => c.toUpperCase());
        return setResult(result);
      }
      case "lorem-ipsum-generator": {
        const n = Math.max(1, Math.min(20, Number(value) || 3));
        const sample = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere, sapien at facilisis tincidunt, justo erat feugiat risus, vitae consequat nibh massa non erat.";
        return setResult(Array.from({length:n},()=>sample).join("\n\n"), `${n} paragraphs`);
      }
      case "markdown-editor": {
        const html = value.split("\n").map(line => line.startsWith("# ") ? `<h1>${escapeHtml(line.slice(2))}</h1>` : line.startsWith("## ") ? `<h2>${escapeHtml(line.slice(3))}</h2>` : line.startsWith("- ") ? `<p>• ${escapeHtml(line.slice(2))}</p>` : `<p>${escapeHtml(line).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/\*(.+?)\*/g,"<em>$1</em>")}</p>`).join("");
        return setResult(html, "HTML preview source");
      }
      case "remove-duplicate-lines": { const lines=value.split(/\r?\n/); const seen=new Set<string>(); return setResult(lines.filter(line=>{const key=line.trim().toLocaleLowerCase();if(seen.has(key))return false;seen.add(key);return true;}).join("\n")); }
      case "slug-generator": return setResult(value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""));
      case "text-analyzer": { const w=words(value); const sentences=value.split(/[.!?]+/u).filter(s=>s.trim()).length; const paragraphs=value.split(/\n\s*\n/).filter(s=>s.trim()).length; return setResult([`Words: ${w.length}`,`Characters: ${value.length}`,`Characters (excluding spaces): ${value.replace(/\s/g,"").length}`,`Sentences (estimated): ${sentences}`,`Paragraphs: ${paragraphs}`,`Lines: ${value ? value.split(/\r?\n/).length : 0}`,`Reading time: ${Math.max(1,Math.ceil(w.length/200))} min at 200 WPM`].join("\n")); }
      case "text-cleaner": return setResult(value.replace(/[\t ]+/g," ").replace(/\s*\n\s*/g,"\n").replace(/\n{3,}/g,"\n\n").trim());
      case "text-diff-checker": { const b=get("compare-text").split(/\r?\n/), a=value.split(/\r?\n/); const max=Math.max(a.length,b.length); const out:string[]=[]; for(let i=0;i<max;i++){if(a[i]===b[i])out.push(`  ${a[i]??""}`);else{if(a[i]!==undefined)out.push(`- ${a[i]}`);if(b[i]!==undefined)out.push(`+ ${b[i]}`);}} return setResult(out.join("\n"), "Line-by-line comparison"); }
      case "text-sorter": return setResult(value.split(/\r?\n/).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:"base"})).join("\n"));
      case "word-counter": return setResult([`Words: ${words(value).length}`,`Characters: ${value.length}`,`Characters without spaces: ${value.replace(/\s/g,"").length}`,`Lines: ${value ? value.split(/\r?\n/).length : 0}`,`Paragraphs: ${value.split(/\n\s*\n/).filter(x=>x.trim()).length}`].join("\n"));
      case "keyword-density-checker": { const k=get("keyword").trim().toLowerCase(); if(!k)throw new Error("Enter a keyword in the Keyword field."); const total=words(value).length; const count=(value.toLowerCase().match(new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"gu"))??[]).length; return setResult(`Keyword: ${k}\nOccurrences: ${count}\nTotal words: ${total}\nDensity: ${total ? (count/total*100).toFixed(2) : "0.00"}%\n\nNote: simple exact phrase count; not a search-engine ranking metric.`); }
      case "base64-converter": {
        if (value.startsWith("decode:")) {
          const bytes = Uint8Array.from(atob(value.slice(7).trim()), c => c.charCodeAt(0));
          return setResult(new TextDecoder().decode(bytes));
        }
        const bytes = new TextEncoder().encode(value);
        const binary = Array.from(bytes, byte => String.fromCharCode(byte)).join("");
        return setResult(btoa(binary));
      }
      case "html-encoder-decoder": return setResult(value.startsWith("decode:") ? new DOMParser().parseFromString(value.slice(7),"text/html").documentElement.textContent ?? "" : escapeHtml(value));
      case "json-formatter": { const parsed=JSON.parse(value); return setResult(JSON.stringify(parsed,null,2)); }
      case "csv-to-json": {
        const rows = parseCsv(value);
        if (rows.length < 2 || !rows[0].some((header) => header.trim())) throw new Error("Provide a header row and at least one data row.");
        const width = Math.max(...rows.map((row) => row.length));
        const headers = Array.from({ length: width }, (_, index) => rows[0][index]?.trim() || "column" + (index + 1));
        if (new Set(headers).size !== headers.length) throw new Error("CSV column names must be unique.");
        const records = rows.slice(1).filter((row) => row.some((cell) => cell.trim())).map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ""])));
        if (!records.length) throw new Error("Provide at least one data row.");
        return setResult(JSON.stringify(records, null, 2));
      }
      case "json-to-csv": {
        const data = JSON.parse(value);
        if (!Array.isArray(data) || !data.length || data.some((row) => !row || typeof row !== "object" || Array.isArray(row))) throw new Error("Input must be a non-empty JSON array of objects.");
        const headers = [...new Set(data.flatMap((row: Record<string, unknown>) => Object.keys(row)))];
        if (!headers.length) throw new Error("Each JSON object must contain at least one property.");
        const cell = (item: unknown) => { const text = item !== null && typeof item === "object" ? JSON.stringify(item) : String(item ?? ""); return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text; };
        return setResult([headers.map(cell).join(","), ...data.map((row: Record<string, unknown>) => headers.map((header) => cell(row[header])).join(","))].join("\n"));
      }
      case "number-system-converter": { const from=Number(get("from-base")),to=Number(get("to-base")); if(![2,8,10,16].includes(from)||![2,8,10,16].includes(to))throw new Error("Bases must be 2, 8, 10 or 16."); const raw=value.trim().toLowerCase();if(!raw)throw new Error("Enter a number to convert.");let sign=1n,body=raw;if(body.startsWith("-")){sign=-1n;body=body.slice(1);}const digits="0123456789abcdefghijklmnopqrstuvwxyz";let n=0n;for(const ch of body){const d=digits.indexOf(ch);if(d<0||d>=from)throw new Error(`The value is not valid in base ${from}.`);n=n*BigInt(from)+BigInt(d);}return setResult((n*sign).toString(to).toUpperCase()); }
      case "unix-timestamp-converter": { const raw=value.trim(); if(!raw)throw new Error("Enter a Unix timestamp or date string."); const numeric=/^-?\d+(?:\.\d+)?$/.test(raw), timestamp=Number(raw); const d=numeric?new Date(timestamp*(Math.abs(timestamp)>1e12?1:1000)):new Date(raw); if(Number.isNaN(d.getTime()))throw new Error("Could not parse this date or timestamp."); return setResult(`ISO: ${d.toISOString()}\nLocal: ${d.toLocaleString()}\nUnix seconds: ${Math.floor(d.getTime()/1000)}\nUnix milliseconds: ${d.getTime()}`); }
      case "url-encoder-decoder": return setResult(value.startsWith("decode:") ? decodeURIComponent(value.slice(7)) : encodeURIComponent(value));
      case "uuid-generator": return setResult(Array.from({length:10},()=>crypto.randomUUID()).join("\n"),"10 UUID v4 identifiers");
      case "xml-formatter": { const doc=new DOMParser().parseFromString(value,"application/xml"); if(doc.querySelector("parsererror"))throw new Error("Invalid XML. Check tags and nesting."); const serializer=new XMLSerializer(); return setResult(serializer.serializeToString(doc).replace(/></g,">\n<")); }
      case "text-binary-converter": {
        if (value.startsWith("decode:")) {
          const groups = value.slice(7).trim().split(/\s+/).filter(Boolean);
          if (!groups.length || groups.some((group) => !/^[01]{1,21}$/.test(group))) throw new Error("Enter binary code points separated by spaces, or use the Encode mode.");
          const points = groups.map((group) => parseInt(group, 2));
          if (points.some((point) => point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff))) throw new Error("One or more binary values are not valid Unicode code points.");
          return setResult(String.fromCodePoint(...points));
        }
        return setResult(Array.from(value).map((character) => character.codePointAt(0)!.toString(2).padStart(8, "0")).join(" "));
      }
      case "password-generator": {
        const requestedLength = Number(get("pass-length"));
        const len = Math.max(8, Math.min(128, Number.isFinite(requestedLength) && requestedLength > 0 ? Math.floor(requestedLength) : 20));
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*_-+=";
        const limit = Math.floor(0x100000000 / chars.length) * chars.length;
        const password: string[] = [];
        while (password.length < len) {
          const random = new Uint32Array(Math.max(16, len - password.length));
          crypto.getRandomValues(random);
          for (const randomValue of random) if (randomValue < limit && password.length < len) password.push(chars[randomValue % chars.length]);
        }
        return setResult(password.join(""), len + " characters · generated with Web Crypto");
      }
      case "password-strength-checker": { const score=[value.length>=12,value.length>=16,/[a-z]/.test(value)&&/[A-Z]/.test(value),/\d/.test(value),/[^A-Za-z0-9]/.test(value)].filter(Boolean).length; return setResult(`Estimated strength: ${["Very weak","Weak","Fair","Strong","Very strong","Excellent"][score]}\nLength: ${value.length}\nLowercase and uppercase: ${/[a-z]/.test(value)&&/[A-Z]/.test(value)?"Yes":"No"}\nNumbers: ${/\d/.test(value)?"Yes":"No"}\nSymbols: ${/[^A-Za-z0-9]/.test(value)?"Yes":"No"}\n\nThis is a local heuristic, not a breach or crack-time check.`); }
      case "qr-generator": throw new Error("Use the QR code preview control below to generate your code.");
      case "bio-generator": return setResult([`Creative: ${value} | Creating every day ✨`,`Professional: ${value} | Sharing ideas, experience and inspiration.`,`Minimal: ${value} • Create. Learn. Grow.`].join("\n\n"));
      case "caption-generator": return setResult([`A little moment, a lasting memory. ✨\n\n${value}`,`POV: You needed this today. 💫\n\n${value}`,`Good vibes, great moments. ❤️\n\n${value}`].join("\n\n---\n\n"));
      case "hashtag-generator": { const tags=value.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]; const unique=[...new Set(tags)].filter(t=>t.length>2); return setResult([...unique,...["foryou","trending","contentcreator","explorepage","dailyinspiration"]].slice(0,20).map(t=>"#"+t).join(" "),"Suggested tags · review relevance before posting"); }
      case "age-calculator": { const raw=get("dob"), parts=/^(\d{4})-(\d{2})-(\d{2})$/.exec(raw); const dob=parts?new Date(Number(parts[1]),Number(parts[2])-1,Number(parts[3])):new Date(raw); if(Number.isNaN(dob.getTime()) || (parts&&(dob.getFullYear()!==Number(parts[1])||dob.getMonth()!==Number(parts[2])-1||dob.getDate()!==Number(parts[3]))) || dob>new Date()) throw new Error("Enter a valid date of birth in the past."); const now=new Date(); let years=now.getFullYear()-dob.getFullYear(), months=now.getMonth()-dob.getMonth(), days=now.getDate()-dob.getDate(); if(days<0){months--;days+=new Date(now.getFullYear(),now.getMonth(),0).getDate();} if(months<0){years--;months+=12;} return setResult(`${years} years, ${months} months and ${days} days`); }
      case "bmi-calculator": { const kg=Number(get("weight-kg")),cm=Number(get("height-cm")); if(!Number.isFinite(kg)||!Number.isFinite(cm)||!(kg>0&&cm>0))throw new Error("Enter a valid positive weight and height in the extra fields."); const bmi=kg/((cm/100)**2); if(!Number.isFinite(bmi))throw new Error("The supplied measurements are outside the supported range."); const group=bmi<18.5?"Underweight":bmi<25?"Healthy range":bmi<30?"Overweight":"Obesity range"; return setResult("BMI: "+bmi.toFixed(1)+"\nCategory: "+group+"\n\nBMI is a screening measure, not a diagnosis."); }
      case "percentage-calculator": { const a=Number(get("percent-value")),b=Number(get("percent-total")); if(!Number.isFinite(a)||!Number.isFinite(b))throw new Error("Enter valid numbers in both fields."); return setResult(`${a}% of ${b} = ${(a/100*b).toLocaleString()}\n${a} is ${b===0?"undefined":(a/b*100).toFixed(2)+"%"} of ${b}`); }
      case "color-picker": { const hex=value.trim()||"#2563eb"; if(!/^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(hex))throw new Error("Enter a valid 3- or 6-digit HEX color."); let h=hex.replace("#","");if(h.length===3)h=[...h].map(x=>x+x).join("");const n=parseInt(h,16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;const [rr,gg,bb]=[r,g,b].map(x=>x/255);const max=Math.max(rr,gg,bb),min=Math.min(rr,gg,bb),d=max-min;let hue=0;if(d){if(max===rr)hue=((gg-bb)/d)%6;else if(max===gg)hue=(bb-rr)/d+2;else hue=(rr-gg)/d+4;hue=Math.round(hue*60);if(hue<0)hue+=360;}const light=(max+min)/2,sat=d?Math.round(d/(1-Math.abs(2*light-1))*100):0;return setResult(`HEX: #${h.toUpperCase()}\nRGB: rgb(${r}, ${g}, ${b})\nHSL: hsl(${hue}, ${sat}%, ${Math.round(light*100)}%)`); }
      case "gradient-generator": { const colors=value.match(/#[0-9a-f]{3,8}/gi)??[]; if(colors.length<2)throw new Error("Enter at least two HEX colors, e.g. #2563eb, #9333ea."); const css=`background: linear-gradient(135deg, ${colors.join(", ")});`;return setResult(css); }
      default: throw new Error("This tool is not implemented yet.");
    }
  };

  run.addEventListener("click", async () => {
    try {
      if (slug === "qr-generator") {
        if (!input.value.trim()) throw new Error("Enter text or a URL first.");
        if (input.value.length > 4000) throw new Error("QR content is limited to 4,000 characters.");
        await loadScript("https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js");
        const QR=(window as any).QRCode;
        if(!QR) throw new Error("QR library failed to load.");
        const preview=document.querySelector("#qr-preview")!;
        preview.innerHTML="";
        new QR(preview,{text:input.value,width:256,height:256,colorDark:"#111827",colorLight:"#ffffff",correctLevel:QR.CorrectLevel.H});
        await new Promise(resolve=>setTimeout(resolve,150));
        const canvas=preview.querySelector("canvas");
        if(!canvas) throw new Error("QR image could not be rendered.");
        downloadBlob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("QR export failed."))));
        output.value="QR code generated successfully.";meta.textContent="QR code ready";(download as HTMLButtonElement).dataset.filename="toolora-qr.png";setStatus("QR code generated in your browser.");return;
      }
      if (input.value.length > 1000000) throw new Error("Text input is limited to 1,000,000 characters to protect browser memory.");
      if (["image-compressor","image-converter","image-cropper","image-resizer","images-to-pdf","pdf-to-images","video-thumbnail-maker","video-metadata-viewer","video-trimmer","video-compressor","video-resizer","video-to-gif","audio-to-wav","audio-trimmer","mp4-to-mp3","audio-format-converter","direct-media-downloader","typing-speed-test","text-to-speech"].includes(slug)) {
        await runSpecial();
      } else {
        if (!input.value.trim() && !["uuid-generator","lorem-ipsum-generator","age-calculator","bmi-calculator","percentage-calculator","password-generator","robots-txt-generator"].includes(slug)) throw new Error("Please enter some input first.");
        runText();
      }
    } catch (error) {
      clearResult();
      setStatus(error instanceof Error ? error.message : "Something went wrong.", true);
    }
  });

  async function runSpecial() {
    if (slug === "video-to-gif") {
      const file = document.querySelector<HTMLInputElement>("#file-input")?.files?.[0];
      if (!file) throw new Error("Choose a video file first.");
      if (!file.type.startsWith("video/") || file.size > 100 * 1024 * 1024) throw new Error("Choose a supported video smaller than 100 MB.");
      const video = document.createElement("video");
      const sourceUrl = URL.createObjectURL(file);
      video.preload = "auto";
      video.playsInline = true;
      video.muted = true;
      const parts: Uint8Array[] = [];
      let totalBytes = 0;
      const addPart = (part: Uint8Array) => { parts.push(part); totalBytes += part.length; };
      const writeWord = (value: number) => new Uint8Array([value & 255, (value >> 8) & 255]);
      const encodeLzw = (pixels: Uint8Array): Uint8Array => {
        const clearCode = 256;
        const endCode = 257;
        let codeSize = 9;
        let nextCode = 258;
        const dictionary = new Map<number, number>();
        const output: number[] = [];
        let bitBuffer = 0;
        let bitCount = 0;
        const writeCode = (code: number) => {
          bitBuffer |= code << bitCount;
          bitCount += codeSize;
          while (bitCount >= 8) {
            output.push(bitBuffer & 255);
            bitBuffer >>>= 8;
            bitCount -= 8;
          }
        };
        writeCode(clearCode);
        if (pixels.length) {
          let prefix = pixels[0];
          for (let i = 1; i < pixels.length; i++) {
            const symbol = pixels[i];
            const key = (prefix << 8) | symbol;
            const existing = dictionary.get(key);
            if (existing !== undefined) {
              prefix = existing;
              continue;
            }
            writeCode(prefix);
            if (nextCode < 4096) {
              dictionary.set(key, nextCode++);
              if (nextCode === (1 << codeSize) && codeSize < 12) codeSize++;
            } else {
              writeCode(clearCode);
              dictionary.clear();
              codeSize = 9;
              nextCode = 258;
            }
            prefix = symbol;
          }
          writeCode(prefix);
        }
        writeCode(endCode);
        if (bitCount > 0) output.push(bitBuffer & 255);
        return Uint8Array.from(output);
      };
      try {
        await new Promise<void>((resolve, reject) => {
          video.onloadedmetadata = () => resolve();
          video.onerror = () => reject(new Error("This browser cannot decode the selected video."));
          const encodedSourceUrl = encodeURI(sourceUrl);
          const parsedSourceUrl = new URL(encodedSourceUrl);
          if (parsedSourceUrl.protocol !== "blob:" || parsedSourceUrl.origin !== window.location.origin) {
            reject(new Error("The selected video source URL is not a trusted local file URL."));
            return;
          }
          video.src = parsedSourceUrl.href;
        });
        if (!Number.isFinite(video.duration) || video.duration <= 0 || video.duration > 600) throw new Error("The source video must be 10 minutes or shorter.");
        if (video.videoWidth < 1 || video.videoHeight < 1 || video.videoWidth * video.videoHeight > 16000000) throw new Error("The source video dimensions exceed the 16-megapixel limit.");
        const start = Number(get("gif-start"));
        const duration = Number(get("gif-duration"));
        const requestedWidth = Number(get("gif-width"));
        if (!Number.isFinite(start) || start < 0 || start >= video.duration) throw new Error("Enter a start time within the source video.");
        if (!Number.isFinite(duration) || duration < 1 || duration > 10 || start + duration > video.duration + 0.01) throw new Error("Choose a GIF duration from 1 to 10 seconds that fits inside the source video.");
        if (![320,480].includes(requestedWidth)) throw new Error("Choose a supported GIF width.");
        const width = Math.min(video.videoWidth, requestedWidth);
        const height = Math.max(1, Math.round(video.videoHeight * (width / video.videoWidth)));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("Canvas processing is unavailable in this browser.");
        const palette = new Uint8Array(768);
        for (let index = 0; index < 256; index++) {
          palette[index * 3] = Math.round(((index >> 5) & 7) * 255 / 7);
          palette[index * 3 + 1] = Math.round(((index >> 2) & 7) * 255 / 7);
          palette[index * 3 + 2] = Math.round((index & 3) * 255 / 3);
        }
        const signature = new TextEncoder().encode("GIF89a");
        addPart(signature);
        addPart(new Uint8Array([width & 255, (width >> 8) & 255, height & 255, (height >> 8) & 255, 0xf7, 0, 0]));
        addPart(palette);
        addPart(new Uint8Array([0x21,0xff,0x0b,0x4e,0x45,0x54,0x53,0x43,0x41,0x50,0x45,0x32,0x2e,0x30,0x03,0x01,0x00,0x00,0x00]));
        const fps = 8;
        const frameDelay = Math.max(2, Math.round(100 / fps));
        const frameCount = Math.max(1, Math.min(80, Math.floor(duration * fps)));
        await new Promise<void>((resolve, reject) => {
          const onSeeked = () => { video.removeEventListener("seeked", onSeeked); resolve(); };
          video.addEventListener("seeked", onSeeked, { once: true });
          video.currentTime = start;
          if (Math.abs(video.currentTime - start) < 0.01) { video.removeEventListener("seeked", onSeeked); resolve(); }
          window.setTimeout(() => reject(new Error("Could not seek to the selected start time.")), 10000);
        });
        await video.play();
        for (let frame = 0; frame < frameCount; frame++) {
          const targetTime = start + frame / fps;
          while (video.currentTime < targetTime && !video.ended) await new Promise((resolve) => window.setTimeout(resolve, 10));
          if (video.ended || video.currentTime > start + duration + 0.05) break;
          context.drawImage(video, 0, 0, width, height);
          const rgba = context.getImageData(0, 0, width, height).data;
          const indexed = new Uint8Array(width * height);
          for (let pixel = 0, offset = 0; pixel < indexed.length; pixel++, offset += 4) {
            indexed[pixel] = ((rgba[offset] >> 5) << 5) | ((rgba[offset + 1] >> 5) << 2) | (rgba[offset + 2] >> 6);
          }
          const control = new Uint8Array([0x21,0xf9,0x04,0x00,frameDelay & 255,(frameDelay >> 8) & 255,0x00,0x00]);
          const descriptor = new Uint8Array([0x2c,0x00,0x00,0x00,0x00,width & 255,(width >> 8) & 255,height & 255,(height >> 8) & 255,0x00]);
          const compressed = encodeLzw(indexed);
          addPart(control);
          addPart(descriptor);
          addPart(new Uint8Array([8]));
          for (let offset = 0; offset < compressed.length; offset += 255) {
            const block = compressed.subarray(offset, Math.min(offset + 255, compressed.length));
            const wrapped = new Uint8Array(block.length + 1);
            wrapped[0] = block.length;
            wrapped.set(block, 1);
            addPart(wrapped);
          }
          addPart(new Uint8Array([0]));
          if (totalBytes > 50 * 1024 * 1024) throw new Error("The GIF would exceed the 50 MB safety limit. Try a shorter clip or smaller width.");
          setStatus("Encoding GIF frame " + (frame + 1) + " of " + frameCount + " locally…");
        }
        video.pause();
        if (parts.length < 7) throw new Error("No video frames could be captured for the GIF.");
        addPart(new Uint8Array([0x3b]));
        const bytes = new Uint8Array(totalBytes);
        let offset = 0;
        for (const part of parts) { bytes.set(part, offset); offset += part.length; }
        const blob = new Blob([bytes], { type: "image/gif" });
        if (blob.size < 100) throw new Error("The browser did not produce a valid GIF.");
        downloadBlob = blob;
        const base = file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 70) || "toolora-video";
        (download as HTMLButtonElement).dataset.filename = base + ".gif";
        output.value = "Animated GIF created locally.\\nSource: " + file.name + "\\nDuration: " + (frameCount / fps).toFixed(2) + " seconds\\nFrames: " + Math.min(frameCount, Math.floor(duration * fps)) + " at " + fps + " fps\\nOutput: " + width + " × " + height + " px, 256-color palette\\nFile size: " + blob.size.toLocaleString() + " bytes.";
        meta.textContent = "Animated GIF ready";
        setStatus("GIF created locally. Use Download to save it.");
      } finally {
        video.pause();
        video.removeAttribute("src");
        video.load();
        URL.revokeObjectURL(sourceUrl);
      }
      return;
    }
    if (["video-trimmer","video-compressor","video-resizer"].includes(slug)) {
      const file = document.querySelector<HTMLInputElement>("#file-input")?.files?.[0];
      if (!file) throw new Error("Choose a video file first.");
      if (!file.type.startsWith("video/") || file.size > 100 * 1024 * 1024) throw new Error("Choose a supported video smaller than 100 MB.");
      const video = document.createElement("video");
      const sourceUrl = URL.createObjectURL(file);
      video.preload = "auto";
      video.playsInline = true;
      video.muted = false;
      let sourceStream: MediaStream | null = null;
      let outputStream: MediaStream | null = null;
      let recorder: MediaRecorder | null = null;
      let frameHandle = 0;
      try {
        await new Promise<void>((resolve, reject) => {
          video.onloadedmetadata = () => resolve();
          video.onerror = () => reject(new Error("This browser cannot decode the selected video."));
          const encodedSourceUrl = encodeURI(sourceUrl);
          const parsedSourceUrl = new URL(encodedSourceUrl);
          if (parsedSourceUrl.protocol !== "blob:" || parsedSourceUrl.origin !== window.location.origin) {
            reject(new Error("The selected video source URL is not a trusted local file URL."));
            return;
          }
          video.src = parsedSourceUrl.href;
        });
        if (!Number.isFinite(video.duration) || video.duration <= 0 || video.duration > 180) throw new Error("Video editing is limited to clips up to 3 minutes.");
        if (video.videoWidth < 1 || video.videoHeight < 1 || video.videoWidth * video.videoHeight > 16000000) throw new Error("The source video dimensions exceed the 16-megapixel limit.");
        const start = slug === "video-trimmer" ? Number(get("video-start")) : 0;
        const requestedEnd = slug === "video-trimmer" ? Number(get("video-end")) : video.duration;
        const end = requestedEnd > 0 ? requestedEnd : video.duration;
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end > video.duration || end <= start) throw new Error("Choose a valid time range within the video duration.");
        if (end - start > 180) throw new Error("The selected clip cannot exceed 3 minutes.");
        const maxWidth = slug === "video-resizer" ? Number(get("video-width")) : video.videoWidth;
        if (!Number.isFinite(maxWidth) || maxWidth < 1) throw new Error("Choose a valid output width.");
        const width = Math.min(video.videoWidth, Math.floor(maxWidth));
        const height = Math.max(2, Math.round(video.videoHeight * (width / video.videoWidth) / 2) * 2);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas video processing is unavailable in this browser.");
        const captureVideoStream = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream;
        if (!captureVideoStream) throw new Error("This browser does not support capturing video playback.");
        sourceStream = captureVideoStream.call(video);
        const canvasStream = canvas.captureStream(30);
        const audioTracks = sourceStream.getAudioTracks();
        for (const track of audioTracks) canvasStream.addTrack(track);
        outputStream = canvasStream;
        const candidates = ["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"];
        const mimeType = candidates.find((type) => MediaRecorder.isTypeSupported(type));
        if (!mimeType) throw new Error("This browser cannot export WebM video. Try a current Chrome or Edge browser.");
        const options: MediaRecorderOptions = { mimeType };
        if (slug === "video-compressor") {
          const bitrate = Number(get("video-bitrate"));
          if (![1000000,2000000,4000000,8000000].includes(bitrate)) throw new Error("Choose a supported compression bitrate.");
          options.videoBitsPerSecond = bitrate;
        } else if (slug === "video-resizer") {
          options.videoBitsPerSecond = 2500000;
        } else {
          options.videoBitsPerSecond = 5000000;
        }
        const chunks: BlobPart[] = [];
        recorder = new MediaRecorder(outputStream, options);
        const stopped = new Promise<void>((resolve, reject) => {
          recorder!.onstop = () => resolve();
          recorder!.onerror = () => reject(new Error("Video recording failed. Your browser may not support this codec."));
        });
        recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
        const drawFrame = () => {
          if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) context.drawImage(video, 0, 0, width, height);
          if (!video.paused && !video.ended) frameHandle = requestAnimationFrame(drawFrame);
        };
        await new Promise<void>((resolve, reject) => {
          const onSeeked = () => { video.removeEventListener("seeked", onSeeked); resolve(); };
          video.addEventListener("seeked", onSeeked, { once: true });
          video.currentTime = start;
          if (Math.abs(video.currentTime - start) < 0.01) { video.removeEventListener("seeked", onSeeked); resolve(); }
          window.setTimeout(() => reject(new Error("Could not seek to the selected start time.")), 10000);
        });
        context.drawImage(video, 0, 0, width, height);
        recorder.start(250);
        frameHandle = requestAnimationFrame(drawFrame);
        setStatus("Processing video locally… keep this tab open until export finishes.");
        await video.play();
        await new Promise<void>((resolve, reject) => {
          const checkTime = () => {
            if (video.currentTime >= end || video.ended) {
              video.pause();
              resolve();
            } else if (video.error) reject(new Error("Video playback failed during export."));
            else window.setTimeout(checkTime, 50);
          };
          checkTime();
        });
        if (frameHandle) cancelAnimationFrame(frameHandle);
        if (recorder.state !== "inactive") recorder.stop();
        await stopped;
        const blob = new Blob(chunks, { type: mimeType });
        if (blob.size < 128) throw new Error("The browser did not produce a valid video export.");
        downloadBlob = blob;
        const base = file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 70) || "toolora-video";
        const suffix = slug === "video-trimmer" ? "trimmed" : slug === "video-compressor" ? "compressed" : "resized";
        (download as HTMLButtonElement).dataset.filename = base + "-" + suffix + ".webm";
        output.value = "Video export completed.\\nSource: " + file.name + "\\nDuration: " + (end - start).toFixed(2) + " seconds\\nOutput: " + width + " × " + height + " WebM\\nOutput size: " + blob.size.toLocaleString() + " bytes\\nAudio: " + (audioTracks.length ? "included" : "no audio track") + ".";
        meta.textContent = "WebM video ready";
        setStatus("Video exported locally as WebM. Use Download to save it.");
      } finally {
        if (frameHandle) cancelAnimationFrame(frameHandle);
        if (recorder && recorder.state !== "inactive") recorder.stop();
        sourceStream?.getTracks().forEach((track) => track.stop());
        outputStream?.getTracks().forEach((track) => track.stop());
        video.pause();
        video.removeAttribute("src");
        video.load();
        URL.revokeObjectURL(sourceUrl);
      }
      return;
    }
    if (slug === "audio-format-converter") {
      const file = document.querySelector<HTMLInputElement>("#file-input")?.files?.[0];
      if (!file) throw new Error("Choose an audio or video file first.");
      if (file.size > 100 * 1024 * 1024) throw new Error("Choose a media file smaller than 100 MB to protect browser memory.");
      const extension = file.name.toLowerCase().split(".").pop() || "";
      const supportedExtensions = ["mp4","m4v","mov","webm","mkv","mp3","m4a","wav","aac","flac","ogg","opus"];
      if (!(file.type.startsWith("video/") || file.type.startsWith("audio/") || supportedExtensions.includes(extension))) {
        throw new Error("Choose a supported MP4, MOV, WebM, MKV, MP3, M4A, WAV, AAC, FLAC or OGG file.");
      }
      const formatChoice = get("audio-output-format");
      const bitrate = Number(get("audio-bitrate"));
      if (!["mp3","m4a","wav","ogg","flac"].includes(formatChoice)) throw new Error("Choose a supported output format.");
      if (!Number.isInteger(bitrate) || ![128,192,256,320].includes(bitrate)) throw new Error("Choose a supported audio bitrate.");
      setStatus("Reading media tracks and preparing the selected encoder. Keep this tab open.");
      let inputMedia: InstanceType<(typeof import("mediabunny"))["Input"]> | null = null;
      try {
        const media = await import("mediabunny");
        inputMedia = new media.Input({ formats: media.ALL_FORMATS, source: new media.BlobSource(file) });
        if (!(await inputMedia.canRead())) throw new Error("This media container could not be read by your browser.");
        const audioTrack = await inputMedia.getPrimaryAudioTrack();
        if (!audioTrack) throw new Error("This file does not contain an audio track.");
        if (!(await audioTrack.canDecode())) throw new Error("Your browser cannot decode this file's audio codec. Try a common MP4/AAC, MP3 or WAV file.");
        const duration = await audioTrack.getDurationFromMetadata();
        if (duration !== null && duration > 600) throw new Error("Media longer than 10 minutes is not supported in this browser tool.");
        const exactDuration = duration === null ? await audioTrack.computeDuration() : duration;
        if (!Number.isFinite(exactDuration) || exactDuration <= 0 || exactDuration > 600) throw new Error("Media must contain between 0 and 10 minutes of audio.");

        let format: InstanceType<typeof media.Mp3OutputFormat> | InstanceType<typeof media.Mp4OutputFormat> | InstanceType<typeof media.WavOutputFormat> | InstanceType<typeof media.OggOutputFormat> | InstanceType<typeof media.FlacOutputFormat>;
        let codec: "mp3" | "aac" | "pcm-s16" | "opus" | "flac";
        let mimeType: string;
        let extensionOut: string;
        if (formatChoice === "mp3") {
          const { registerMp3Encoder } = await import("@mediabunny/mp3-encoder");
          registerMp3Encoder();
          format = new media.Mp3OutputFormat(); codec = "mp3"; mimeType = "audio/mpeg"; extensionOut = "mp3";
        } else if (formatChoice === "m4a") {
          if (!(await media.canEncodeAudio("aac"))) {
            const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
            registerAacEncoder();
          }
          format = new media.Mp4OutputFormat(); codec = "aac"; mimeType = "audio/mp4"; extensionOut = "m4a";
        } else if (formatChoice === "wav") {
          format = new media.WavOutputFormat(); codec = "pcm-s16"; mimeType = "audio/wav"; extensionOut = "wav";
        } else if (formatChoice === "ogg") {
          if (!(await media.canEncodeAudio("opus"))) throw new Error("This browser cannot encode OGG/Opus audio. Try MP3, M4A or WAV instead.");
          format = new media.OggOutputFormat(); codec = "opus"; mimeType = "audio/ogg"; extensionOut = "ogg";
        } else {
          if (!(await media.canEncodeAudio("flac"))) {
            const { registerFlacEncoder } = await import("@mediabunny/flac-encoder");
            registerFlacEncoder();
          }
          format = new media.FlacOutputFormat(); codec = "flac"; mimeType = "audio/flac"; extensionOut = "flac";
        }
        const outputMedia = new media.Output({ format, target: new media.BufferTarget() });
        const audioOptions: { codec: typeof codec; bitrate?: number; sampleFormat?: "s16"; forceTranscode: boolean } = { codec, forceTranscode: true };
        if (["mp3","m4a","ogg"].includes(formatChoice)) audioOptions.bitrate = bitrate * 1000;
        if (formatChoice === "wav" || formatChoice === "flac") audioOptions.sampleFormat = "s16";
        const conversion = await media.Conversion.init({
          input: inputMedia, output: outputMedia, tracks: "primary",
          video: { discard: true }, audio: audioOptions
        });
        if (!conversion.isValid) throw new Error("This media could not be converted to " + formatChoice.toUpperCase() + " with the codecs available in your browser.");
        conversion.onProgress = (progress: number) => setStatus("Converting to " + formatChoice.toUpperCase() + "… " + Math.round(progress * 100) + "%");
        await conversion.execute();
        const result = outputMedia.target.buffer;
        if (!(result instanceof ArrayBuffer) || result.byteLength < 64) throw new Error("The selected encoder did not produce a valid output file.");
        downloadBlob = new Blob([result], { type: mimeType });
        const baseName = file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 80) || "toolora-media";
        const filename = baseName + "." + extensionOut;
        output.value = "Conversion completed.\\nSource: " + file.name + "\\nOutput format: " + formatChoice.toUpperCase() + "\\nDuration: " + exactDuration.toFixed(2) + " seconds" + (["mp3","m4a","ogg"].includes(formatChoice) ? "\\nAudio bitrate: " + bitrate + " kbps" : formatChoice === "flac" ? "\\nEncoding: lossless FLAC" : "\\nEncoding: 16-bit PCM") + "\\nOutput size: " + result.byteLength.toLocaleString() + " bytes. The video track was not included.";
        meta.textContent = formatChoice.toUpperCase() + " ready";
        (download as HTMLButtonElement).dataset.filename = filename;
        setStatus(formatChoice.toUpperCase() + " created locally in your browser. Download " + filename + ".");
      } catch (error) {
        if (error instanceof Error) throw error;
        throw new Error("The media could not be converted. Check browser codec support and try another file.");
      } finally {
        inputMedia?.dispose();
      }
      return;
    }
    if (slug === "mp4-to-mp3") {
      const file = document.querySelector<HTMLInputElement>("#file-input")?.files?.[0];
      if (!file) throw new Error("Choose an MP4, MOV, WebM or supported audio file first.");
      if (file.size > 100 * 1024 * 1024) throw new Error("Choose a media file smaller than 100 MB to protect browser memory.");
      const extension = file.name.toLowerCase().split(".").pop() || "";
      const supportedExtensions = ["mp4","m4v","mov","webm","mkv","mp3","m4a","wav","aac","flac","ogg"];
      if (!(file.type.startsWith("video/") || file.type.startsWith("audio/") || supportedExtensions.includes(extension))) {
        throw new Error("Choose a supported video or audio file such as MP4, MOV, WebM, MP3 or WAV.");
      }
      const bitrate = Number(get("mp3-bitrate"));
      if (![96,128,192,256,320].includes(bitrate)) throw new Error("Choose a supported MP3 bitrate.");
      setStatus("Reading media tracks and preparing the MP3 encoder. Keep this tab open.");
      let inputMedia: InstanceType<(typeof import("mediabunny"))["Input"]> | null = null;
      try {
        const [{ Input, ALL_FORMATS, BlobSource, Output, BufferTarget, Mp3OutputFormat, Conversion }, { registerMp3Encoder }] = await Promise.all([
          import("mediabunny"),
          import("@mediabunny/mp3-encoder")
        ]);
        registerMp3Encoder();
        inputMedia = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
        if (!(await inputMedia.canRead())) throw new Error("This media container could not be read by your browser.");
        const audioTrack = await inputMedia.getPrimaryAudioTrack();
        if (!audioTrack) throw new Error("This file does not contain an audio track.");
        if (!(await audioTrack.canDecode())) throw new Error("Your browser cannot decode this file's audio codec. Try an MP4 with AAC audio or a WebM with Opus audio.");
        const duration = await audioTrack.getDurationFromMetadata();
        if (duration !== null && duration > 600) throw new Error("Media longer than 10 minutes is not supported in this browser tool.");
        const exactDuration = duration === null ? await audioTrack.computeDuration() : duration;
        if (!Number.isFinite(exactDuration) || exactDuration <= 0 || exactDuration > 600) throw new Error("Media must contain between 0 and 10 minutes of audio.");
        const outputMedia = new Output({ format: new Mp3OutputFormat(), target: new BufferTarget() });
        const conversion = await Conversion.init({
          input: inputMedia,
          output: outputMedia,
          tracks: "primary",
          video: { discard: true },
          audio: { codec: "mp3", bitrate: bitrate * 1000, forceTranscode: true }
        });
        if (!conversion.isValid) throw new Error("This media could not be converted to MP3 with the codecs available in your browser.");
        conversion.onProgress = (progress: number) => setStatus("Encoding MP3 at " + bitrate + " kbps… " + Math.round(progress * 100) + "%");
        await conversion.execute();
        const result = outputMedia.target.buffer;
        if (!(result instanceof ArrayBuffer) || result.byteLength < 128) throw new Error("MP3 encoding did not produce a valid output file.");
        downloadBlob = new Blob([result], { type: "audio/mpeg" });
        const baseName = file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 80) || "toolora-audio";
        const filename = baseName + ".mp3";
        output.value = "MP3 conversion completed.\\nSource: " + file.name + "\\nDuration: " + exactDuration.toFixed(2) + " seconds\\nAudio bitrate: " + bitrate + " kbps\\nOutput size: " + result.byteLength.toLocaleString() + " bytes.\\nThe video track was not included.";
        meta.textContent = "MP3 ready";
        (download as HTMLButtonElement).dataset.filename = filename;
        setStatus("MP3 created locally in your browser. Download " + filename + ".");
      } catch (error) {
        if (error instanceof Error) throw error;
        throw new Error("The media could not be converted. Check browser codec support and try another file.");
      } finally {
        inputMedia?.dispose();
      }
      return;
    }
    if (slug === "direct-media-downloader") {
      let url: URL;
      try { url = new URL(input.value.trim()); } catch { throw new Error("Enter a valid direct HTTPS media-file URL."); }
      if (url.protocol !== "https:") throw new Error("Only HTTPS media URLs are supported.");
      const blockedHosts = ["youtube.com","youtu.be","instagram.com","tiktok.com","facebook.com","fb.watch"];
      if (blockedHosts.some((host) => url.hostname === host || url.hostname.endsWith("." + host))) {
        throw new Error("Social-media share links are not direct media files. Use the platform's official download or export option for content you own.");
      }
      let response: Response;
      try { response = await fetch(url.href, { credentials: "omit", mode: "cors", redirect: "follow" }); }
      catch { throw new Error("The source blocked browser access (CORS) or the link is unavailable. Use a direct file URL from a server that permits cross-origin access."); }
      if (!response.ok) throw new Error("The media server returned HTTP " + response.status + ".");
      const type = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!(type.startsWith("video/") || type.startsWith("audio/") || type === "application/octet-stream")) throw new Error("The URL returned a webpage or unsupported content, not a direct audio/video file.");
      const declared = Number(response.headers.get("content-length") || 0);
      if (declared > 100 * 1024 * 1024) throw new Error("The direct media file exceeds the 100 MB browser limit.");
      const blob = await response.blob();
      if (!blob.size || blob.size > 100 * 1024 * 1024) throw new Error("The downloaded file is empty or exceeds the 100 MB browser limit.");
      const disposition = response.headers.get("content-disposition") || "";
      const match = /filename\*?=(?:UTF-8''|")?([^";]+)/i.exec(disposition);
      let filename = match?.[1] ? decodeURIComponent(match[1].replace(/^"|"$/g, "")) : decodeURIComponent(url.pathname.split("/").pop() || "media-file");
      filename = filename.replace(/[\\/<>:"|?*\u0000-\u001f]/g, "_").slice(0, 120) || "media-file";
      downloadBlob = blob;
      output.value = "Downloaded " + filename + "\\nType: " + (type || blob.type || "unknown") + "\\nSize: " + blob.size.toLocaleString() + " bytes. Use Download to save the file.";
      meta.textContent = "Media file ready";
      (download as HTMLButtonElement).dataset.filename = filename;
      setStatus("Direct media file retrieved. Use Download to save it.");
      return;
    }
    if (slug === "video-thumbnail-maker" || slug === "video-metadata-viewer") {
      const file = document.querySelector<HTMLInputElement>("#file-input")?.files?.[0];
      if (!file) throw new Error("Choose a video file first.");
      if (file.size > 200 * 1024 * 1024) throw new Error("Choose a video smaller than 200 MB.");
      if (!file.type.startsWith("video/")) throw new Error("Choose a supported video file.");
      const video = document.createElement("video");
      const url = URL.createObjectURL(file);
      video.preload = "metadata";
      video.muted = true;
      video.playsInline = true;
      try {
        await new Promise<void>((resolve, reject) => {
          video.onloadedmetadata = () => resolve();
          video.onerror = () => reject(new Error("This browser cannot read the video's format or codec."));
          video.src = url;
        });
        if (!Number.isFinite(video.duration) || video.duration <= 0 || video.videoWidth < 1 || video.videoHeight < 1) throw new Error("The video has no readable duration or dimensions.");
        if (video.duration > 3600) throw new Error("Videos longer than 60 minutes are not supported.");
        if (slug === "video-metadata-viewer") {
          const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a;
          const divisor = gcd(video.videoWidth, video.videoHeight);
          setResult("File: " + file.name + "\\nType: " + (file.type || "unknown") + "\\nSize: " + file.size.toLocaleString() + " bytes (" + (file.size / 1048576).toFixed(2) + " MB)\\nDuration: " + video.duration.toFixed(2) + " seconds\\nDimensions: " + video.videoWidth + " × " + video.videoHeight + "\\nAspect ratio: " + (video.videoWidth / divisor) + ":" + (video.videoHeight / divisor) + "\\nLast modified: " + new Date(file.lastModified).toLocaleString(), "Video metadata ready");
          setStatus("Video metadata read locally in your browser.");
          return;
        }
        const timestamp = Number(get("thumbnail-time"));
        if (!Number.isFinite(timestamp) || timestamp < 0 || timestamp > video.duration) throw new Error("Enter a frame timestamp between 0 and " + video.duration.toFixed(2) + " seconds.");
        await new Promise<void>((resolve, reject) => {
          video.onseeked = () => resolve();
          video.onerror = () => reject(new Error("Could not seek to the requested frame."));
          video.currentTime = timestamp;
        });
        const pixels = video.videoWidth * video.videoHeight;
        if (pixels > 16000000) throw new Error("The video frame exceeds the 16-megapixel thumbnail limit.");
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas is unavailable in this browser.");
        context.drawImage(video, 0, 0);
        downloadBlob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not export the thumbnail.")), "image/jpeg", 0.9));
        output.value = "Thumbnail captured at " + timestamp.toFixed(2) + " seconds.\\nDimensions: " + canvas.width + " × " + canvas.height + "\\nFormat: JPEG. Use Download to save it.";
        meta.textContent = "Thumbnail ready";
        (download as HTMLButtonElement).dataset.filename = "toolora-video-thumbnail.jpg";
        setStatus("Video thumbnail created locally in your browser.");
        canvas.width = 0; canvas.height = 0;
      } finally {
        video.removeAttribute("src");
        video.load();
        URL.revokeObjectURL(url);
      }
      return;
    }
    if (slug === "audio-to-wav" || slug === "audio-trimmer") {
      const file = document.querySelector<HTMLInputElement>("#file-input")?.files?.[0];
      if (!file) throw new Error("Choose an audio file first.");
      if (!file.type.startsWith("audio/") || file.size > 100 * 1024 * 1024) throw new Error("Choose a supported audio file smaller than 100 MB.");
      const audioContext = new AudioContext();
      let buffer: AudioBuffer;
      try { buffer = await audioContext.decodeAudioData(await file.arrayBuffer()); }
      catch { throw new Error("This browser cannot decode the selected audio format."); }
      finally { await audioContext.close(); }
      if (!buffer.length || buffer.duration > 300) throw new Error("Audio must be longer than zero and no more than 5 minutes.");
      const start = slug === "audio-trimmer" ? Number(get("audio-start")) : 0;
      const requestedEnd = slug === "audio-trimmer" ? Number(get("audio-end")) : buffer.duration;
      const end = requestedEnd > 0 ? requestedEnd : buffer.duration;
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end > buffer.duration || end <= start) throw new Error("Choose a valid audio range within 0 and " + buffer.duration.toFixed(2) + " seconds.");
      const startFrame = Math.floor(start * buffer.sampleRate);
      const endFrame = Math.min(buffer.length, Math.floor(end * buffer.sampleRate));
      const frames = endFrame - startFrame;
      if (frames < 1) throw new Error("The selected audio range is too short.");
      const channels = Math.min(2, buffer.numberOfChannels);
      const channelData = Array.from({ length: channels }, (_, channel) => buffer.getChannelData(channel));
      const bytesPerSample = 2;
      const dataBytes = frames * channels * bytesPerSample;
      if (dataBytes > 80 * 1024 * 1024) throw new Error("The WAV output would exceed the 80 MB safety limit. Trim a shorter section.");
      const wav = new ArrayBuffer(44 + dataBytes);
      const view = new DataView(wav);
      const write = (offset: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
      write(0, "RIFF"); view.setUint32(4, 36 + dataBytes, true); write(8, "WAVE"); write(12, "fmt "); view.setUint32(16, 16, true);
      view.setUint16(20, 1, true); view.setUint16(22, channels, true); view.setUint32(24, buffer.sampleRate, true);
      view.setUint32(28, buffer.sampleRate * channels * bytesPerSample, true); view.setUint16(32, channels * bytesPerSample, true); view.setUint16(34, 16, true);
      write(36, "data"); view.setUint32(40, dataBytes, true);
      let offset = 44;
      for (let i = 0; i < frames; i++) {
        for (let channel = 0; channel < channels; channel++) {
          const sample = Math.max(-1, Math.min(1, channelData[channel][startFrame + i]));
          view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
          offset += 2;
        }
      }
      downloadBlob = new Blob([wav], { type: "audio/wav" });
      output.value = (slug === "audio-trimmer" ? "Trimmed audio: " + start.toFixed(2) + "–" + end.toFixed(2) + " seconds" : "Audio converted to WAV") + "\\nDuration: " + (frames / buffer.sampleRate).toFixed(2) + " seconds\\nChannels: " + channels + "\\nSample rate: " + buffer.sampleRate + " Hz\\nOutput size: " + (44 + dataBytes).toLocaleString() + " bytes. Use Download to save it.";
      meta.textContent = "WAV file ready";
      (download as HTMLButtonElement).dataset.filename = slug === "audio-trimmer" ? "toolora-audio-trim.wav" : "toolora-audio.wav";
      setStatus("WAV file created locally in your browser.");
      return;
    }
    if (slug === "images-to-pdf") {
      const files=Array.from(document.querySelector<HTMLInputElement>("#file-input")?.files??[]);
      if(!files.length) throw new Error("Choose one or more images first.");
      if(files.length>40) throw new Error("Choose no more than 40 images per PDF.");
      if(files.some((file)=>file.size>25*1024*1024)) throw new Error("Each image must be smaller than 25 MB.");
      if(files.reduce((total,file)=>total+file.size,0)>50*1024*1024) throw new Error("The combined image size must be under 50 MB.");
      const { jsPDF } = await import("jspdf");
      const pdf=new jsPDF({orientation:"portrait",unit:"pt",format:"a4"});
      let totalPixels=0;
      for(let i=0;i<files.length;i++){
        const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error("Could not read image."));reader.readAsDataURL(files[i]);});
        const image=new Image();await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("Invalid image file."));image.src=data;});
        if(image.width>12000||image.height>12000||image.width*image.height>40000000) throw new Error("An image exceeds the 40-megapixel safety limit.");
        totalPixels+=image.width*image.height;
        if(totalPixels>100000000) throw new Error("The combined images exceed the 100-megapixel processing limit.");
        const pageW=595.28,pageH=841.89,ratio=Math.min(pageW/image.width,pageH/image.height);
        if(i>0)pdf.addPage();
        pdf.addImage(data,files[i].type==="image/png"?"PNG":"JPEG",(pageW-image.width*ratio)/2,(pageH-image.height*ratio)/2,image.width*ratio,image.height*ratio);
      }
      downloadBlob=pdf.output("blob");output.value=`${files.length} image(s) combined into a PDF. Use Download to save it.`;meta.textContent="PDF created";(download as HTMLButtonElement).dataset.filename="toolora-images.pdf";setStatus("PDF created in your browser.");return;
    }
    if (slug === "pdf-to-images") {
      const file=document.querySelector<HTMLInputElement>("#file-input")?.files?.[0];
      if(!file) throw new Error("Choose a PDF file first.");
      if(file.size>30*1024*1024) throw new Error("Choose a PDF smaller than 30 MB.");
      const pdfjs=await import("pdfjs-dist");
      const workerModule=await import("pdfjs-dist/build/pdf.worker.mjs?url");
      pdfjs.GlobalWorkerOptions.workerSrc=workerModule.default;
      const loadingTask=pdfjs.getDocument({
        data:new Uint8Array(await file.arrayBuffer()),
        enableXfa:false,
        maxImageSize:40000000,
        cMapUrl:"/pdfjs/cmaps/",
        cMapPacked:true,
        standardFontDataUrl:"/pdfjs/standard_fonts/",
        wasmUrl:"/pdfjs/wasm/",
        iccUrl:"/pdfjs/iccs/"
      });
      const doc=await loadingTask.promise;
      if(doc.numPages>100){await loadingTask.destroy();throw new Error("This PDF has more than 100 pages. Split it into smaller files first.");}
      try {
        let totalPixels=0;
        for(let p=1;p<=doc.numPages;p++){
          const page=await doc.getPage(p),viewport=page.getViewport({scale:1.5});
          const pagePixels=Math.ceil(viewport.width)*Math.ceil(viewport.height);
          if(viewport.width>12000||viewport.height>12000||pagePixels>40000000) throw new Error("A PDF page exceeds the 40-megapixel safety limit.");
          totalPixels+=pagePixels;
          if(totalPixels>100000000) throw new Error("This PDF exceeds the 100-megapixel total processing limit. Split it into smaller files first.");
          const canvas=document.createElement("canvas");
          try {
            canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
            const pageContext=canvas.getContext("2d");if(!pageContext)throw new Error("Canvas is unavailable.");await page.render({canvas,canvasContext:pageContext,viewport}).promise;
            const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Page export failed.")),"image/png"));
            downloadFile(blob,"toolora-page-"+p+".png");
          } finally {
            page.cleanup();
            canvas.width=0;canvas.height=0;
          }
        }
        output.value=doc.numPages+" page(s) exported as PNG images. Your browser may show multiple downloads.";meta.textContent="PDF pages exported";setStatus("PDF pages converted locally.");
      } finally {
        await loadingTask.destroy();
      }
      return;
    }
    if (["image-compressor","image-converter","image-cropper","image-resizer"].includes(slug)) {
      const file=document.querySelector<HTMLInputElement>("#file-input")?.files?.[0];
      if(!file) throw new Error("Choose an image file first.");
      if(!file.type.startsWith("image/")) throw new Error("Choose a supported image file.");
      if(file.size>25*1024*1024) throw new Error("Choose an image smaller than 25 MB.");
      const image=new Image(),url=URL.createObjectURL(file);
      try {
        await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("Could not open this image."));image.src=url;});
        if(image.width>12000||image.height>12000||image.width*image.height>40000000) throw new Error("This image exceeds the 40-megapixel safety limit.");
        const requestedWidth=Number(get("image-width"))||image.width;
        const requestedHeight=Number(get("image-height"))||image.height;
        if(!Number.isFinite(requestedWidth)||!Number.isFinite(requestedHeight)||requestedWidth<1||requestedHeight<1) throw new Error("Enter valid positive output dimensions.");
        let width=slug==="image-cropper"?Math.min(image.width,Math.floor(requestedWidth)):Math.floor(requestedWidth);
        let height=slug==="image-cropper"?Math.min(image.height,Math.floor(requestedHeight)):Math.floor(requestedHeight);
        if(slug==="image-resizer"){const hasWidth=Number(get("image-width"))>0,hasHeight=Number(get("image-height"))>0;if(hasWidth&&!hasHeight)height=Math.max(1,Math.round(image.height*(width/image.width)));else if(hasHeight&&!hasWidth)width=Math.max(1,Math.round(image.width*(height/image.height)));}
        if(width>12000||height>12000||width*height>40000000) throw new Error("Output dimensions exceed the 40-megapixel safety limit.");
        const canvas=document.createElement("canvas"),context=canvas.getContext("2d");
        if(!context) throw new Error("Canvas is unavailable in this browser.");
        canvas.width=width;canvas.height=height;
        const type=slug==="image-converter"?(get("image-format")||"image/png"):"image/jpeg";
        if(type==="image/jpeg"){context.fillStyle="#ffffff";context.fillRect(0,0,width,height);}
        if(slug==="image-cropper"){
          const targetAspect=width/height,sourceAspect=image.width/image.height;
          if(sourceAspect>targetAspect){const sourceWidth=image.height*targetAspect;const sourceX=(image.width-sourceWidth)/2;context.drawImage(image,sourceX,0,sourceWidth,image.height,0,0,width,height);}
          else {const sourceHeight=image.width/targetAspect;const sourceY=(image.height-sourceHeight)/2;context.drawImage(image,0,sourceY,image.width,sourceHeight,0,0,width,height);}
        } else { context.drawImage(image,0,0,width,height); }
        const quality=Math.min(1,Math.max(0.1,Number(get("image-quality"))||0.82));
        const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(new Error("Image export failed.")),type,quality));
        if(blob.type!==type) throw new Error("This browser does not support the selected output format.");
        downloadBlob=blob;
        const extension=type==="image/jpeg"?"jpg":type.split("/")[1]||"png";
        output.value="Original: "+image.width+" × "+image.height+"\nOutput: "+width+" × "+height+"\nOriginal size: "+file.size.toLocaleString()+" bytes\nOutput size: "+blob.size.toLocaleString()+" bytes\nFormat: "+type;
        meta.textContent="Image processed";
        (download as HTMLButtonElement).dataset.filename="toolora-"+slug+"."+extension;
        setStatus("Image processed locally. Use Download to save it.");
      } finally { image.src="";URL.revokeObjectURL(url); }
      return;
    }
    if(slug==="text-to-speech"){if(!input.value.trim())throw new Error("Enter text to read aloud.");if(!("speechSynthesis" in window))throw new Error("Speech synthesis is not supported in this browser.");speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(input.value));setStatus("Speech playback started using your browser voice.");return;}
    if(slug==="typing-speed-test"){if(!typingStarted){typingStarted=Date.now();setStatus("Timer started. Type your text in the box, then click Run tool again.");return;}const mins=(Date.now()-typingStarted)/60000,wpm=Math.round(words(input.value).length/Math.max(mins,.01));setResult(`Elapsed: ${Math.round((Date.now()-typingStarted)/1000)} seconds\nWords per minute: ${wpm}\nCharacters: ${input.value.length}`);typingStarted=0;return;}
    throw new Error("This tool mode is not available.");
  }
  if(slug==="qr-generator"){ input.placeholder="Enter a URL or text to encode."; const preview=document.createElement("div");preview.id="qr-preview";preview.className="mt-5 flex justify-center";extra.append(preview); }
  if(slug==="text-to-speech")input.placeholder="Enter the text you want to hear.";
  if(slug==="typing-speed-test")input.placeholder="Click Run tool to start, then type your text and click again.";
  copy.addEventListener("click", async()=>{if(!output.value){setStatus("There is no result to copy.",true);return;}try{await navigator.clipboard.writeText(output.value);setStatus("Result copied to clipboard.");}catch{setStatus("Clipboard access was blocked by the browser.",true);}});
  download.addEventListener("click",()=>{if(downloadBlob){downloadFile(downloadBlob, (download as HTMLButtonElement).dataset.filename ?? `toolora-${slug}.txt`);return;}if(!output.value){setStatus("There is no result to download.",true);return;}downloadFile(new Blob([output.value],{type:"text/plain;charset=utf-8"}),`toolora-${slug}.txt`);});
  reset.addEventListener("click",()=>{input.value="";output.value="";extra.querySelectorAll("input,select").forEach(el=>{if(el instanceof HTMLInputElement)el.value=el.type==="file"?"":el.defaultValue;else if(el instanceof HTMLSelectElement)el.selectedIndex=0;});document.querySelector("#qr-preview")?.replaceChildren();downloadBlob=null;delete download.dataset.filename;typingStarted=0;meta.textContent="Waiting for input";setStatus("Ready for new input.");});
}

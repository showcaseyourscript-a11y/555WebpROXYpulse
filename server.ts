import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import * as cheerio from "cheerio";

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Helper to encode/decode URLs for proxy privacy
function decodeProxyUrl(encodedUrl: string): string {
  try {
    if (!encodedUrl) return "";
    // Check if it's base64 encoded
    if (encodedUrl.startsWith("b64:")) {
      return Buffer.from(encodedUrl.slice(4), "base64").toString("utf-8");
    }
    // Check if hex encoded
    if (encodedUrl.startsWith("hex:")) {
      return Buffer.from(encodedUrl.slice(4), "hex").toString("utf-8");
    }
    // Otherwise standard URI decode
    return decodeURIComponent(encodedUrl);
  } catch {
    return encodedUrl;
  }
}

function encodeProxyUrl(url: string, type: string = "raw"): string {
  if (type === "b64") {
    return "b64:" + Buffer.from(url).toString("base64");
  }
  if (type === "hex") {
    return "hex:" + Buffer.from(url).toString("hex");
  }
  return encodeURIComponent(url);
}

// Ensure URL has protocol
function normalizeTargetUrl(rawUrl: string): string {
  let cleaned = rawUrl.trim();
  if (!cleaned) return "";
  if (!/^https?:\/\//i.test(cleaned)) {
    // Check if it looks like a search query vs domain
    if (cleaned.includes(".") && !cleaned.includes(" ")) {
      cleaned = "https://" + cleaned;
    } else {
      // Search query default to DuckDuckGo or Google
      cleaned = `https://duckduckgo.com/html/?q=${encodeURIComponent(cleaned)}`;
    }
  }
  return cleaned;
}

// User Agent presets
const USER_AGENTS: Record<string, string> = {
  desktop_chrome: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  desktop_firefox: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0",
  mobile_iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
  mobile_android: "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
};

// Region IP/Headers simulation
const REGION_CONFIGS: Record<string, { name: string; ip: string; country: string }> = {
  us_east: { name: "US East (New York)", ip: "198.51.100.45", country: "US" },
  us_west: { name: "US West (Oregon)", ip: "198.51.100.88", country: "US" },
  eu_de: { name: "EU (Frankfurt)", ip: "185.220.101.5", country: "DE" },
  eu_uk: { name: "UK (London)", ip: "185.220.102.12", country: "GB" },
  asia_jp: { name: "Asia (Tokyo)", ip: "153.120.40.99", country: "JP" },
};

// --- Proxy Core API Endpoint ---
app.all("/api/proxy", async (req, res) => {
  try {
    const rawTarget = (req.query.url as string) || (req.body?.url as string);
    if (!rawTarget) {
      res.status(400).send("Missing target URL parameter.");
      return;
    }

    const decodedUrl = decodeProxyUrl(rawTarget);
    const targetUrl = normalizeTargetUrl(decodedUrl);

    if (!targetUrl) {
      res.status(400).send("Invalid target URL.");
      return;
    }

    const regionKey = (req.query.region as string) || "us_east";
    const region = REGION_CONFIGS[regionKey] || REGION_CONFIGS.us_east;

    const allowCookies = req.query.allowCookies !== "false";
    const stripScripts = req.query.stripScripts === "true";
    const encodeUrlType = (req.query.encodeUrlType as string) || "raw";
    const userAgentKey = (req.query.ua as string) || "desktop_chrome";
    const userAgent = USER_AGENTS[userAgentKey] || USER_AGENTS.desktop_chrome;

    const parsedTarget = new URL(targetUrl);

    // Build outbound headers
    const outgoingHeaders: Record<string, string> = {
      "User-Agent": userAgent,
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9,ru;q=0.8",
      "X-Forwarded-For": region.ip,
      "X-Real-IP": region.ip,
      "X-PulseProxy-Node": region.name,
    };

    if (allowCookies && req.headers.cookie) {
      outgoingHeaders["Cookie"] = req.headers.cookie;
    }

    // Perform fetch with timeout
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(targetUrl, {
      method: req.method === "POST" ? "POST" : "GET",
      headers: outgoingHeaders,
      redirect: "follow",
      signal: controller.signal,
      body: req.method === "POST" && req.body ? JSON.stringify(req.body) : undefined,
    }).finally(() => clearTimeout(timeout));

    const contentType = response.headers.get("content-type") || "";

    // Set CORS & Security Overrides
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.setHeader("X-PulseProxy-Target", targetUrl);
    res.setHeader("X-PulseProxy-Status", response.status.toString());

    // Remove frame-blocking headers from target response
    const forbiddenHeaders = [
      "x-frame-options",
      "content-security-policy",
      "content-security-policy-report-only",
      "cross-origin-embedder-policy",
      "cross-origin-opener-policy",
      "strict-transport-security",
    ];

    response.headers.forEach((val, key) => {
      const lowerKey = key.toLowerCase();
      if (!forbiddenHeaders.includes(lowerKey) && lowerKey !== "content-length" && lowerKey !== "content-encoding") {
        res.setHeader(key, val);
      }
    });

    // Handle HTML content rewriting
    if (contentType.includes("text/html")) {
      const htmlText = await response.text();
      const $ = cheerio.load(htmlText);

      // Function to wrap URL into proxy URL
      const wrapUrl = (urlStr: string | undefined): string => {
        if (!urlStr || urlStr.startsWith("data:") || urlStr.startsWith("#") || urlStr.startsWith("javascript:")) {
          return urlStr || "";
        }
        try {
          const absolute = new URL(urlStr, targetUrl).href;
          const enc = encodeProxyUrl(absolute, encodeUrlType);
          return `/api/proxy?url=${enc}&region=${regionKey}&ua=${userAgentKey}&allowCookies=${allowCookies}&stripScripts=${stripScripts}&encodeUrlType=${encodeUrlType}`;
        } catch {
          return urlStr;
        }
      };

      // Strip scripts if user requested
      if (stripScripts) {
        $("script").remove();
        $("[onclick]").removeAttr("onclick");
        $("[onload]").removeAttr("onload");
      }

      // Rewrite links & forms
      $("a[href]").each((_, el) => {
        const href = $(el).attr("href");
        $(el).attr("href", wrapUrl(href));
        $(el).attr("target", "_self"); // prevent breaking out of proxy window
      });

      $("form[action]").each((_, el) => {
        const action = $(el).attr("action");
        $(el).attr("action", wrapUrl(action));
      });

      // Rewrite resources: images, scripts, stylesheets, audio, video, iframe
      $("img[src]").each((_, el) => {
        $(el).attr("src", wrapUrl($(el).attr("src")));
      });
      $("img[srcset]").each((_, el) => {
        // Simple srcset handling
        const srcset = $(el).attr("srcset");
        if (srcset) {
          const rewritten = srcset
            .split(",")
            .map((part) => {
              const [url, size] = part.trim().split(/\s+/);
              return `${wrapUrl(url)} ${size || ""}`.trim();
            })
            .join(", ");
          $(el).attr("srcset", rewritten);
        }
      });
      $("script[src]").each((_, el) => {
        if (!stripScripts) {
          $(el).attr("src", wrapUrl($(el).attr("src")));
        }
      });
      $("link[rel='stylesheet']").each((_, el) => {
        $(el).attr("href", wrapUrl($(el).attr("href")));
      });
      $("iframe[src]").each((_, el) => {
        $(el).attr("src", wrapUrl($(el).attr("src")));
      });
      $("source[src]").each((_, el) => {
        $(el).attr("src", wrapUrl($(el).attr("src")));
      });

      // Add base tag for un-rewritten relative assets
      if ($("head").length > 0) {
        $("head").prepend(`<base href="${parsedTarget.origin}${parsedTarget.pathname}">`);
      }

      // Inject small script to capture in-page link clicks & dynamic location changes
      const clientScript = `
        <script>
          (function() {
            window.__PULSE_PROXY_TARGET__ = "${targetUrl}";
            window.__PULSE_PROXY_BASE__ = "${parsedTarget.origin}";
            
            // Intercept internal link clicks if missed by parser
            document.addEventListener('click', function(e) {
              var anchor = e.target.closest('a');
              if (anchor && anchor.href && !anchor.href.includes('/api/proxy')) {
                if (anchor.href.startsWith('javascript:') || anchor.href.startsWith('#')) return;
                e.preventDefault();
                var target = anchor.href;
                window.location.href = '/api/proxy?url=' + encodeURIComponent(target);
              }
            }, true);
          })();
        </script>
      `;

      $("body").append(clientScript);

      res.status(response.status).send($.html());
      return;
    }

    // Handle CSS content rewriting
    if (contentType.includes("text/css")) {
      const cssText = await response.text();
      const rewrittenCss = cssText.replace(/url\(\s*['"]?([^'"\)]+)['"]?\s*\)/gi, (match, p1) => {
        if (p1.startsWith("data:") || p1.startsWith("#")) return match;
        try {
          const abs = new URL(p1, targetUrl).href;
          const enc = encodeProxyUrl(abs, encodeUrlType);
          return `url('/api/proxy?url=${enc}')`;
        } catch {
          return match;
        }
      });
      res.status(response.status).send(rewrittenCss);
      return;
    }

    // Handle binary / media / stream content
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    res.status(response.status).send(buffer);

  } catch (error: any) {
    console.error("Proxy Error:", error);
    res.status(502).send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>PulseProxyWeb - Gateway Error</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; }
            .card { background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 32px; max-width: 520px; width: 100%; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5); text-align: center; }
            .icon { font-size: 48px; margin-bottom: 16px; color: #ef4444; }
            h1 { font-size: 22px; font-weight: 700; margin: 0 0 12px 0; color: #f1f5f9; }
            p { font-size: 14px; color: #94a3b8; line-height: 1.6; margin: 0 0 24px 0; }
            .btn { display: inline-flex; align-items: center; justify-content: center; background: #3b82f6; color: white; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: 600; font-size: 14px; transition: background 0.2s; }
            .btn:hover { background: #2563eb; }
            .code { background: #0f172a; padding: 8px 12px; border-radius: 6px; font-family: monospace; font-size: 12px; color: #f43f5e; text-align: left; overflow-x: auto; margin-bottom: 20px; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="icon">⚠️</div>
            <h1>Proxy Connection Failed</h1>
            <p>PulseProxyWeb could not retrieve the requested target website. The remote server might be down, blocking requests, or refusing connections.</p>
            <div class="code">${error?.message || "ETIMEDOUT / Gateway Error"}</div>
            <a href="/" class="btn">Return to PulseProxy Home</a>
          </div>
        </body>
      </html>
    `);
  }
});

// --- Proxy Server Info & Status API ---
app.get("/api/proxy/info", (req, res) => {
  res.json({
    name: "PulseProxyWeb Core Engine",
    version: "2.4.0",
    status: "Operational",
    uptime: Math.floor(process.uptime()),
    nodes: Object.entries(REGION_CONFIGS).map(([id, conf]) => ({
      id,
      name: conf.name,
      country: conf.country,
      ip: conf.ip,
      pingMs: Math.floor(15 + Math.random() * 45),
      status: "Online",
      loadPercentage: Math.floor(20 + Math.random() * 55),
    })),
    userAgents: Object.keys(USER_AGENTS),
  });
});

// --- Site Reachability & Security Inspection API ---
app.get("/api/proxy/check-site", async (req, res) => {
  const target = req.query.url as string;
  if (!target) {
    res.status(400).json({ error: "Missing url parameter" });
    return;
  }
  const normUrl = normalizeTargetUrl(target);
  const startTime = Date.now();
  try {
    const resp = await fetch(normUrl, { method: "HEAD", redirect: "follow" });
    const responseTime = Date.now() - startTime;
    res.json({
      url: normUrl,
      reachable: true,
      status: resp.status,
      statusText: resp.statusText,
      responseTimeMs: responseTime,
      server: resp.headers.get("server") || "Unknown",
      contentType: resp.headers.get("content-type") || "Unknown",
      sslSecured: normUrl.startsWith("https"),
      bypassAvailable: true,
    });
  } catch (err: any) {
    res.json({
      url: normUrl,
      reachable: false,
      error: err.message,
      bypassAvailable: true,
    });
  }
});

async function startServer() {
  // Vite middleware setup for dev vs prod static files
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PulseProxyWeb Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

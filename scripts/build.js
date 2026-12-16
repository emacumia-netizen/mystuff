/* MyStudy Production Build & PWA Verification Script */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");

function assert(cond, msg) {
  if (!cond) {
    console.error(`BUILD ERROR: ${msg}`);
    process.exit(1);
  }
}

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  // PNG signature + IHDR width/height at bytes 16..23
  assert(buf.length > 24 && buf.slice(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), `${filePath} is not a valid PNG`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20)
  };
}

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

console.log("1. Checking JavaScript syntax...");
const jsFiles = [
  "scripts/dev-server.js",
  "sw.js",
  "js/i18n.js",
  "js/icons.js",
  "js/store.js",
  "js/charts.js",
  "js/views.js",
  "js/modals.js",
  "js/ocr-ai.js",
  "js/myke-coach.js",
  "js/app.js"
];
for (const rel of jsFiles) {
  const full = path.join(ROOT, rel);
  assert(fs.existsSync(full), `Missing file: ${rel}`);
  execFileSync(process.execPath, ["--check", full], { stdio: "inherit" });
}
console.log(`   Verified ${jsFiles.length} JS files.`);

console.log("2. Validating PWA manifest & icons...");
const manifestPath = path.join(ROOT, "manifest.json");
assert(fs.existsSync(manifestPath), "Missing manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
assert(manifest.name === "MyStudy", `Expected manifest.name "MyStudy", got "${manifest.name}"`);
assert(manifest.display === "standalone", `Expected manifest.display "standalone", got "${manifest.display}"`);
assert(manifest.start_url === "/", `Expected manifest.start_url "/", got "${manifest.start_url}"`);

const icon512 = path.join(ROOT, "public/icon-512.png");
const icon180 = path.join(ROOT, "public/icon-180.png");
const icon192 = path.join(ROOT, "public/icon-192.png");
assert(fs.existsSync(icon512), "Missing public/icon-512.png");
assert(fs.existsSync(icon180), "Missing public/icon-180.png");
assert(fs.existsSync(icon192), "Missing public/icon-192.png");

const d512 = readPngDimensions(icon512);
const d180 = readPngDimensions(icon180);
const d192 = readPngDimensions(icon192);
assert(d512.width === 512 && d512.height === 512, `public/icon-512.png must be 512x512, got ${d512.width}x${d512.height}`);
assert(d180.width === 180 && d180.height === 180, `public/icon-180.png must be 180x180, got ${d180.width}x${d180.height}`);
assert(d192.width === 192 && d192.height === 192, `public/icon-192.png must be 192x192, got ${d192.width}x${d192.height}`);
console.log("   Verified manifest.json and PNG icons (512x512, 192x192, 180x180).");

console.log("3. Validating iOS Safari PWA tags in index.html...");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
assert(html.includes('rel="manifest"'), 'index.html missing <link rel="manifest">');
assert(html.includes('rel="apple-touch-icon"'), 'index.html missing <link rel="apple-touch-icon">');
assert(html.includes('name="apple-mobile-web-app-capable" content="yes"'), 'index.html missing apple-mobile-web-app-capable meta');
assert(html.includes('name="apple-mobile-web-app-status-bar-style" content="black-translucent"'), 'index.html missing apple-mobile-web-app-status-bar-style meta');
console.log("   Verified iOS PWA meta and link tags.");

console.log("4. Building dist/ output...");
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
for (const entry of ["index.html", "manifest.json", "sw.js", "css", "js", "public"]) {
  copyRecursive(path.join(ROOT, entry), path.join(DIST, entry));
}

console.log("Build completed successfully! Output ready in dist/");

// Splits index.html into one preview file per component for the Claude Design project.
// Each preview's first line is the @dsCard marker the Design System pane indexes.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const head = html.slice(html.indexOf("<head>") + 6, html.indexOf("</head>"))
  .replaceAll('href="fonts/', 'href="../fonts/')
  .replaceAll('href="tokens.css"', 'href="../tokens.css"')
  .replaceAll('href="components.css"', 'href="../components.css"')
  .replace(/<title>.*<\/title>/, "<title>__TITLE__</title>");
const script = html.slice(html.lastIndexOf("<script>"), html.lastIndexOf("</script>") + 9);
const body = html.slice(html.indexOf('<body class="fj">') + 17, html.lastIndexOf("<script>"));

const parts = body.split(/<!-- card: (.+?) -->/);
const out = new URL("./previews/", import.meta.url);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const made = [];
for (let i = 1; i < parts.length; i += 2) {
  const [group, name] = parts[i].split("|").map((s) => s.trim());
  const markup = parts[i + 1]
    .replace(/<main id="top">|<\/main>/g, "")
    .replaceAll('src="assets/', 'src="../assets/')
    .trim();
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const page = `<!-- @dsCard group="${group}" -->
<!doctype html>
<html lang="en">
<head>${head.replace("__TITLE__", `${name} — Fungal DB`)}</head>
<body class="fj">
${markup}
${script}
</body>
</html>
`;
  writeFileSync(new URL(`${slug}.html`, out), page);
  made.push(`previews/${slug}.html  (${group} / ${name})`);
}
console.log(made.join("\n"));

import {
  cpSync,
  rmSync,
  glob,
  readFile,
  writeFile,
  copyFileSync,
} from "node:fs";

import renderMathInElement from "katex/contrib/auto-render";
import { JSDOM } from "jsdom";

// Copy source files
cpSync("src", "dist", { recursive: true });

// Copy KaTeX files
cpSync("node_modules/katex/dist/fonts", "dist/fonts", { recursive: true });
copyFileSync("node_modules/katex/dist/katex.min.css", "dist/katex.min.css");

// Delete redundant typescript sources
glob("dist/**/*.ts", (err, matches) => {
  if (err) throw err;
  matches.forEach((element) => rmSync(element));
});

// Render KaTeX statically/in place
async function renderMathInHTMLFile(file) {
  readFile(file, { encoding: "utf8" }, (err, data) => {
    if (err) throw err;

    const dom = new JSDOM(data);
    globalThis.document = dom.window.document;
    globalThis.Node = dom.window.Node;

    renderMathInElement(dom.window.document.body, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false },
      ],
    });

    writeFile(file, dom.serialize(), () => {
      console.log(`Rendered math in ${file}`);
    });
  });
}

glob("dist/**/*.html", (err, files) => {
  if (err) throw err;
  files.forEach((file) => renderMathInHTMLFile(file));
});

import { cpSync, rmSync, glob } from "node:fs";

cpSync("src", "dist", { recursive: true });

glob("dist/**/*.ts", (err, matches) => {
  if (err) throw err;
  matches.forEach((element) => rmSync(element));
});

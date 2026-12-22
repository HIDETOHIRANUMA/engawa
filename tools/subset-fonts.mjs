// Makes the three small web fonts the sites use, from the full open-licence fonts:
//   Archivo (Latin), weights 400-900, widths 100-125 %;
//   Noto Sans JP, weights 400-900, only the Japanese characters the sites show;
//   Dela Gothic One, only the characters of the towns' names and 縁側.
// Run it again after adding Japanese text or a town:
//   node tools/subset-fonts.mjs <folder with Archivo-Variable.ttf, NotoSansJP-Variable.ttf
//                                and DelaGothicOne-Regular.ttf, and their OFL texts>
// It needs Python with fonttools and brotli (pip install fonttools brotli).
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "src", "shared", "fonts");

/**
 * Builds the subset fonts.
 */
class FontSubset {
  /**
   * Latin characters the pages use, beyond ASCII.
   */
  static LATIN_EXTRA = "·–—‘’“”•…×¥€²³°≤≥→←↗✓✕−±½¼¾";

  /**
   * Collect every Japanese character in the sources.
   *
   * :return: The characters, sorted.
   */
  static japaneseCharacters() {
    const found = new Set("、。・「」『』（）〜ー々　0123456789".split(""));
    for (const file of FontSubset.sourceFiles(join(ROOT, "src"))) {
      for (const character of readFileSync(file, "utf8")) {
        const code = character.codePointAt(0);
        if ((code >= 0x3000 && code <= 0x30ff) || (code >= 0x4e00 && code <= 0x9fff) || (code >= 0xff00 && code <= 0xffef)) {
          found.add(character);
        }
      }
    }
    return [...found].sort().join("");
  }

  /**
   * The characters of the towns' Japanese names, and of Engawa's.
   *
   * :return: The characters.
   */
  static townNames() {
    const towns = join(ROOT, "src", "towns");
    const names = readdirSync(towns).map((id) => /nameJa: "([^"]+)"/.exec(readFileSync(join(towns, id, "town-data.js"), "utf8"))[1]);
    return ["縁側", ...names].join("");
  }

  /**
   * List the text files under a folder.
   *
   * :param folder: The folder.
   * :return: The file paths.
   */
  static sourceFiles(folder) {
    const files = [];
    for (const name of readdirSync(folder)) {
      const path = join(folder, name);
      if (statSync(path).isDirectory()) {
        if (name !== "fonts") {
          files.push(...FontSubset.sourceFiles(path));
        }
      } else if (/\.(js|mjs|html|css|hocon|json|md)$/.test(name)) {
        files.push(path);
      }
    }
    return files;
  }

  /**
   * Make both fonts.
   *
   * :param fontsDir: The folder with the full fonts.
   */
  static run(fontsDir) {
    mkdirSync(OUT, { recursive: true });
    const work = join(OUT, ".work");
    mkdirSync(work, { recursive: true });
    // Archivo: keep the weight axis from 400 to 900 and the width axis from 100 to 125.
    const archivo = join(work, "archivo-instance.ttf");
    execFileSync("python3", ["-m", "fontTools.varLib.instancer", join(fontsDir, "Archivo-Variable.ttf"), "wght=400:900", "wdth=100:125", "-o", archivo], { stdio: "inherit" });
    const latin = `${String.fromCharCode(...Array.from({ length: 95 }, (_, index) => 32 + index))}${FontSubset.LATIN_EXTRA}`;
    writeFileSync(join(work, "latin.txt"), latin);
    execFileSync("python3", ["-m", "fontTools.subset", archivo, `--text-file=${join(work, "latin.txt")}`, "--flavor=woff2", "--layout-features=kern,liga,tnum,lnum,case", `--output-file=${join(OUT, "archivo.woff2")}`], { stdio: "inherit" });
    // Noto Sans JP: keep the weight axis from 400 to 900, only the characters in use.
    const noto = join(work, "noto-instance.ttf");
    execFileSync("python3", ["-m", "fontTools.varLib.instancer", join(fontsDir, "NotoSansJP-Variable.ttf"), "wght=400:900", "-o", noto], { stdio: "inherit" });
    writeFileSync(join(work, "ja.txt"), `${FontSubset.japaneseCharacters()}${latin}`);
    execFileSync("python3", ["-m", "fontTools.subset", noto, `--text-file=${join(work, "ja.txt")}`, "--flavor=woff2", "--layout-features=palt,kern,vert", `--output-file=${join(OUT, "noto-sans-jp.woff2")}`], { stdio: "inherit" });
    // Dela Gothic One: the towns' names, large.
    writeFileSync(join(work, "names.txt"), FontSubset.townNames());
    execFileSync("python3", ["-m", "fontTools.subset", join(fontsDir, "DelaGothicOne-Regular.ttf"), `--text-file=${join(work, "names.txt")}`, "--flavor=woff2", "--layout-features=palt,kern,vert", `--output-file=${join(OUT, "dela-gothic-one.woff2")}`], { stdio: "inherit" });
    for (const [from, to] of [["OFL_Archivo.txt", "Archivo-OFL.txt"], ["OFL_NotoSansJP.txt", "NotoSansJP-OFL.txt"], ["OFL_DelaGothicOne.txt", "DelaGothicOne-OFL.txt"]]) {
      writeFileSync(join(OUT, to), readFileSync(join(fontsDir, from)));
    }
    rmSync(work, { recursive: true, force: true });
    for (const name of readdirSync(OUT)) {
      console.log(`${name}\t${statSync(join(OUT, name)).size} bytes`);
    }
  }
}

FontSubset.run(process.argv[2] || ".");

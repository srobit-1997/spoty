const fs = require("fs");
const path = require("path");

const MUSIC_DIR = "../";   
const NF_DIR = "../NF";
const NOT_FOUND_FILE = "./not_found.txt";

// ==========================
// INIT
// ==========================

if (!fs.existsSync(NF_DIR)) {
  fs.mkdirSync(NF_DIR);
}

// ==========================
// CLEANER (TITLE GUESS)
// ==========================

function cleanGuess(filename) {
  let name = filename.replace(/\.[^/.]+$/, "");

  // remove track numbers
  name = name.replace(/^\d+[\s._-]*/, "");

  // remove common noise words
  const junk = [
    "official",
    "video",
    "audio",
    "remaster",
    "remastered",
    "hd",
    "lyrics",
    "feat",
    "ft",
    "full",
    "version"
  ];

  junk.forEach(word => {
    const regex = new RegExp(word, "gi");
    name = name.replace(regex, "");
  });

  // normalize separators
  name = name.replace(/[_\.]+/g, " ");
  name = name.replace(/\s+/g, " ").trim();

  return name;
}

// ==========================
// YOUTUBE SEARCH SUGGESTION (NO API)
// ==========================

function buildYouTubeQuery(guess) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(guess)}`;
}

// ==========================
// PROCESS
// ==========================

function run() {
  const content = fs.readFileSync(NOT_FOUND_FILE, "utf-8");
  const lines = content.split("\n").filter(Boolean);

  console.log(`📦 NF files: ${lines.length}`);

  for (const file of lines) {
    const source = path.join(MUSIC_DIR, file);
    const nfTarget = path.join(NF_DIR, file);

    if (!fs.existsSync(source)) {
      console.log(`❌ missing: ${file}`);
      continue;
    }

    const guess = cleanGuess(file);
    const yt = buildYouTubeQuery(guess);

    console.log("\n======================");
    console.log("📄 file:", file);
    console.log("🤖 guess:", guess);
    console.log("🔎 youtube:", yt);

    // rename attempt (simple heuristic)
    const newName = guess + path.extname(file);
    const newPath = path.join(MUSIC_DIR, newName);

    try {
      // ha a guess nem üres és nem túl rövid
      if (guess.length > 5) {
        fs.renameSync(source, newPath);
        console.log("✅ renamed:", newName);
      } else {
        throw new Error("bad guess");
      }
    } catch (e) {
      // fallback → NF folder
      fs.renameSync(source, nfTarget);
      console.log("📦 moved to NF");
    }
  }

  console.log("\n✔️ done");
}

run();
const fs = require("fs");
const path = require("path");

const MUSIC_DIR = "../";   // ide rakd a zenéket
const TARGET_DIR = "../deleted"; // ide kerülnek a törlendő fájlok
const FOUND_FILE = "./found.txt";

// ==========================
// INIT
// ==========================

if (!fs.existsSync(TARGET_DIR)) {
  fs.mkdirSync(TARGET_DIR);
}

// ==========================
// READ FOUND.TXT
// ==========================

const content = fs.readFileSync(FOUND_FILE, "utf-8");

const lines = content.split("\n").filter(Boolean);

// ==========================
// PARSE
// ==========================

const files = lines.map(line => {
  // format: filename -> spotify:track:xxx
  return line.split(" -> ")[0];
});

// ==========================
// MOVE FILES
// ==========================

let moved = 0;
let missing = 0;

for (const file of files) {
  const source = path.join(MUSIC_DIR, file);
  const target = path.join(TARGET_DIR, file);

  if (fs.existsSync(source)) {
    fs.renameSync(source, target);
    console.log(`📦 moved: ${file}`);
    moved++;
  } else {
    console.log(`❌ not found: ${file}`);
    missing++;
  }
}

console.log("\n=== RESULT ===");
console.log(`Moved: ${moved}`);
console.log(`Missing: ${missing}`);
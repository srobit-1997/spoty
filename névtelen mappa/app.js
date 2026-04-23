// ==========================
// CONFIG
// ==========================

const ACCESS_TOKEN = ''
const MUSIC_DIR = "../";   // ide rakd a zenéket

// ==========================
// IMPORTOK
// ==========================

const fs = require("fs");
const path = require("path");
const mm = require("music-metadata");

// ==========================
// HELPERS
// ==========================

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function parseFilename(file) {
  const name = file.replace(/\.[^/.]+$/, "");
  const parts = name.split(" - ");

  if (parts.length >= 2) {
    return {
      artist: parts[0],
      title: parts.slice(1).join(" - "),
    };
  }
  return null;
}

// ==========================
// SPOTIFY SEARCH
// ==========================

async function searchTrack(artist, title) {
  const query = `${artist} ${title}`;
  const encoded = encodeURIComponent(query);

  const url = `https://api.spotify.com/v1/search?q=${encoded}&type=track&limit=1`;

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
      },
    });

    const data = await res.json();

    const item = data.tracks?.items?.[0];

    if (!item) {
      console.log(`❌ Nincs találat: ${artist} - ${title}`);
      return null;
    }

    const result = {
      name: item.name,
      artist: item.artists[0].name,
      uri: item.uri,
    };

    console.log(`✅ ${result.artist} - ${result.name}`);

    return result;

  } catch (err) {
    console.log("💥 Hiba:", err.message);
    return null;
  }
}

// ==========================
// PLAYLIST
// ==========================

async function createPlaylist(trackUris) {
  // user lekérés
  const meRes = await fetch("https://api.spotify.com/v1/me", {
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`,
    },
  });

  const me = await meRes.json();

  // playlist létrehozás
  const playlistRes = await fetch(
    `https://api.spotify.com/v1/users/${me.id}/playlists`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: "Local import",
        description: "Auto generated playlist",
        public: false,
      }),
    }
  );

  const playlist = await playlistRes.json();

  console.log("🎧 Playlist:", playlist.external_urls?.spotify);

  // track-ek hozzáadása (max 100 / request)
  for (let i = 0; i < trackUris.length; i += 100) {
    const chunk = trackUris.slice(i, i + 100);

    await fetch(
      `https://api.spotify.com/v1/playlists/${playlist.id}/tracks`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          uris: chunk,
        }),
      }
    );
  }

  console.log("✅ Számok hozzáadva");
}

// ==========================
// MAIN
// ==========================

async function run() {
  const files = fs.readdirSync(MUSIC_DIR);

  const found = [];
  const notFound = [];

  console.log(`📁 Fájlok: ${files.length}`);

  for (const file of files) {
    const fullPath = path.join(MUSIC_DIR, file);

    try {
      const metadata = await mm.parseFile(fullPath);

      let title = metadata.common.title;
      let artist = metadata.common.artist;

      // fallback filename-re
      if (!title || !artist) {
        const parsed = parseFilename(file);
        if (parsed) {
          title = parsed.title;
          artist = parsed.artist;
        }
      }

      if (!title || !artist) {
        console.log(`❌ nincs meta: ${file}`);
        notFound.push(file);
        continue;
      }

      const result = await searchTrack(artist, title);

      if (result) {
        found.push({
          file,
          uri: result.uri,
        });
      } else {
        notFound.push(`${artist} - ${title}`);
      }

      await sleep(200); // rate limit

    } catch (err) {
      console.log(`💥 hiba: ${file}`);
      notFound.push(file);
    }
  }

  // ==========================
  // PLAYLIST CREATE
  // ==========================

  if (found.length > 0) {
    const uris = found.map((f) => f.uri);
    await createPlaylist(uris);
  } else {
    console.log("⚠️ nincs hozzáadható szám");
  }

  // ==========================
  // LOG FILES
  // ==========================

  fs.writeFileSync(
    "found.txt",
    found.map((f) => `${f.file} -> ${f.uri}`).join("\n")
  );

  fs.writeFileSync("not_found.txt", notFound.join("\n"));

  console.log("✔️ kész");
}

// ==========================

run();
// ==========================
// CONFIG
// ==========================

const ACCESS_TOKEN = 'YOUR_SPOTIFY_TOKEN'; // ide jön a Spotify token
const REPORT_FILE = "./report.txt";

// ==========================
// IMPORTS
// ==========================

const fs = require("fs");

// Node 18+ fetch support assumed

// ==========================
// HELPERS
// ==========================

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function cleanQuery(line) {
  // NF: Artist - Title -> url -> moved:false
  const match = line.match(/NF:\s*(.*?)\s*->/);
  return match ? match[1].trim() : null;
}

// ==========================
// SPOTIFY SEARCH
// ==========================

async function searchTrack(query) {
  const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=1`;

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
      },
    });

    const data = await res.json();

    const item = data.tracks?.items?.[0];

    if (!item) return null;

    return {
      name: item.name,
      artist: item.artists[0].name,
      uri: item.uri,
    };

  } catch (err) {
    console.log("💥 Spotify error:", err.message);
    return null;
  }
}

// ==========================
// PLAYLIST
// ==========================

async function createPlaylist(trackUris) {
  const me = await (await fetch("https://api.spotify.com/v1/me", {
    headers: { Authorization: `Bearer ${ACCESS_TOKEN}` }
  })).json();

  const playlist = await (await fetch(
    `https://api.spotify.com/v1/users/${me.id}/playlists`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: "Report Recovery Playlist",
        description: "Recovered from report.txt",
        public: false,
      }),
    }
  )).json();

  console.log("🎧 Playlist:", playlist.external_urls.spotify);

  for (let i = 0; i < trackUris.length; i += 100) {
    await fetch(
      `https://api.spotify.com/v1/playlists/${playlist.id}/tracks`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          uris: trackUris.slice(i, i + 100),
        }),
      }
    );
  }

  console.log("✅ Playlist kész");
}

// ==========================
// MAIN
// ==========================

async function run() {

  const report = fs.readFileSync(REPORT_FILE, "utf-8")
    .split("\n")
    .filter(Boolean);

  const nfTracks = report
    .filter(l => l.startsWith("NF:"))
    .map(cleanQuery)
    .filter(Boolean);

  const foundTracks = report
    .filter(l => l.startsWith("FOUND:"))
    .map(l => {
      const uri = l.split("->")[1]?.trim();
      return uri ? uri : null;
    })
    .filter(Boolean);

  console.log(`📄 NF: ${nfTracks.length}`);
  console.log(`🎯 FOUND: ${foundTracks.length}`);

  const recovered = [];

  // ==========================
  // TRY RECOVER NF
  // ==========================

  for (const q of nfTracks) {
    const result = await searchTrack(q);

    if (result) {
      console.log(`✅ recovered: ${q}`);
      recovered.push(result.uri);
    } else {
      console.log(`❌ still NF: ${q}`);
    }

    await sleep(200);
  }

  // ==========================
  // FINAL LIST
  // ==========================

  const allUris = [
    ...foundTracks,
    ...recovered
  ];

  if (allUris.length > 0) {
    await createPlaylist(allUris);
  } else {
    console.log("⚠️ semmi nem lett found");
  }

  // ==========================
  // OUTPUT REPORT
  // ==========================

  fs.writeFileSync(
    "recovered.txt",
    recovered.join("\n")
  );

  console.log("✔️ kész");
}

run();
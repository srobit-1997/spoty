const ACCESS_TOKEN = '';


const PLAYLIST_A = "07ddaqGBVyFpJaGj9L5AUU";// ide jön az egyik playlist ID-je
const PLAYLIST_B = "7sLz97UOMJxutZMOVnHpgL";

// ==========================
// GET CURRENT USER
// ==========================
async function getMe() {
  const res = await fetch("https://api.spotify.com/v1/me", {
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`
    }
  });

  const data = await res.json();

  if (!res.ok) {
    console.log("❌ /me error:", data);
    return null;
  }

  return data;
}

// ==========================
// GET ALL TRACKS
// ==========================
async function getAllTracks(playlistId) {
  let url = `https://api.spotify.com/v1/playlists/${playlistId}/tracks`;
  const tracks = [];

  while (url) {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`
      }
    });

    const data = await res.json();

    if (!res.ok) {
      console.log(`❌ playlist error (${playlistId}):`, data);
      return [];
    }

    if (data.items?.length) {
      for (const item of data.items) {
        if (item?.track?.uri) {
          tracks.push(item.track.uri);
        }
      }
    }

    url = data.next;
  }

  return tracks;
}

// ==========================
// CREATE PLAYLIST
// ==========================
async function createPlaylist(userId, name) {
  const res = await fetch(
    `https://api.spotify.com/v1/users/${userId}/playlists`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name,
        description: "Merged playlist (auto generated)",
        public: false
      })
    }
  );

  const data = await res.json();

  if (!res.ok) {
    console.log("❌ playlist create failed:", data);
    return null;
  }

  return data;
}

// ==========================
// ADD TRACKS
// ==========================
async function addTracks(playlistId, uris) {
  for (let i = 0; i < uris.length; i += 100) {
    const chunk = uris.slice(i, i + 100);

    const res = await fetch(
      `https://api.spotify.com/v1/playlists/${playlistId}/tracks`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ACCESS_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          uris: chunk
        })
      }
    );

    const data = await res.json();

    if (!res.ok) {
      console.log("❌ add tracks error:", data);
    }
  }
}

// ==========================
// MAIN
// ==========================
(async function run() {
  console.log("🎧 Loading user...");

  const me = await getMe();
  if (!me) return;

  console.log("👤 User:", me.display_name);

  console.log("🎧 Loading playlists...");

  const [a, b] = await Promise.all([
    getAllTracks(PLAYLIST_A),
    getAllTracks(PLAYLIST_B)
  ]);

  console.log("📦 A:", a.length);
  console.log("📦 B:", b.length);

  if (a.length === 0 && b.length === 0) {
    console.log("💥 Mindkét playlist üres vagy nem elérhető.");
    return;
  }

  const merged = [...new Set([...a, ...b])];

  console.log("🔀 Merged:", merged.length);

  console.log("🎵 Creating playlist...");

  const playlist = await createPlaylist(me.id, "Merged Playlist");

  if (!playlist) {
    console.log("💥 Nem sikerült playlistet létrehozni.");
    return;
  }

  console.log("🎧 Playlist URL:", playlist.external_urls?.spotify);

  console.log("⬆️ Uploading tracks...");

  await addTracks(playlist.id, merged);

  console.log("✅ DONE");
})();


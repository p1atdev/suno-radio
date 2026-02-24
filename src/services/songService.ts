import type { Song } from "../schema/song";
import { parseSongs } from "../schema/song";

const SONG_LIST_ENDPOINT =
  "https://studio-api.prod.suno.com/api/living_radio/thebetterdefault/song-list";

export async function fetchSongs(): Promise<Song[]> {
  const res = await fetch(SONG_LIST_ENDPOINT);
  if (!res.ok) {
    throw new Error(`API request failed: ${res.status} ${res.statusText}`);
  }

  const payload: unknown = await res.json();
  const songs = parseSongs(payload);

  if (songs.length === 0) {
    throw new Error("No playable songs found.");
  }

  return songs;
}

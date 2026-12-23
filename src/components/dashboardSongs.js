import { useMemo } from "react";
import CopyButton from "./copyButton";
import { downloadCsv } from "../utils/helpers";

// "  Tum Hi  Ho " and "tum hi ho" count as the same song.
const songKey = (title) => title.trim().replace(/\s+/g, " ").toLowerCase();

// Songs requested by guests who are coming, most requested first,
// each with the guests who asked for it.
export const groupSongs = (invites) => {
  const groups = new Map();
  for (const invite of invites) {
    const title = invite.songRequest?.trim();
    if (!title || invite.rsvpStatus !== "attending") continue;

    const key = songKey(title);
    if (!groups.has(key)) groups.set(key, { title: title.replace(/\s+/g, " "), guests: [] });
    groups.get(key).guests.push(invite);
  }
  return [...groups.values()].sort(
    (a, b) => b.guests.length - a.guests.length || a.title.localeCompare(b.title)
  );
};

const guestLabel = (invite) => (invite.relation ? `${invite.name} (${invite.relation})` : invite.name);

const exportSongs = (songs) =>
  downloadCsv("song-requests.csv", [
    ["Song", "Requests", "Requested by"],
    ...songs.map((s) => [s.title, s.guests.length, s.guests.map(guestLabel).join("; ")]),
  ]);

function DashboardSongs({ invites }) {
  const songs = useMemo(() => groupSongs(invites), [invites]);
  const playlist = songs.map((s, i) => `${i + 1}. ${s.title}`).join("\n");
  const requestCount = songs.reduce((sum, s) => sum + s.guests.length, 0);

  return (
    <div className="dashboard-card">
      <div className="card-header">
        <h2>🎵 Song requests</h2>
        {songs.length > 0 && (
          <div className="card-header__actions">
            <CopyButton text={playlist} label="Copy song list" className="btn btn-secondary" />
            <button className="btn btn-secondary" onClick={() => exportSongs(songs)}>
              ⬇ Export
            </button>
          </div>
        )}
      </div>

      <p className="muted">
        Songs your guests would love to hear, asked when they RSVP "Attending". The most requested
        songs are at the top. "Copy song list" gives a simple numbered list you can send to your DJ.
      </p>

      {songs.length === 0 ? (
        <p className="muted">
          No song requests yet. Guests can add one when they accept their invite.
        </p>
      ) : (
        <>
          <p className="summary-line">
            <strong>{songs.length}</strong> {songs.length === 1 ? "song" : "songs"} from{" "}
            <strong>{requestCount}</strong> {requestCount === 1 ? "guest" : "guests"}
          </p>
          <ol className="song-list">
            {songs.map((song) => (
              <li key={songKey(song.title)} className="song-list__item">
                <div className="song-list__head">
                  <strong className="song-list__title">{song.title}</strong>
                  {song.guests.length > 1 && (
                    <span className="badge badge--attending">{song.guests.length} requests</span>
                  )}
                </div>
                <p className="song-list__guests">
                  Requested by {song.guests.map(guestLabel).join(", ")}
                </p>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}

export default DashboardSongs;

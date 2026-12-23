import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import NotFound from "../components/notFound";
import { publicGET, publicPOST } from "../apis/service";
import InvitationCard from "../components/invitationCard";
import { formatDate, rememberInvite } from "../utils/helpers";
import "../styles/publicDashboard/WeddingPage.css";
import "../styles/invite/invitePage.css";

const range = (n) => Array.from({ length: n }, (_, i) => i + 1);

function RsvpSummary({ invite, justResponded, onChange, canChange }) {
  const attending = invite.rsvpStatus === "attending";
  return (
    <div className={`rsvp-summary rsvp-summary--${invite.rsvpStatus}`}>
      {justResponded && (
        <h3>
          {attending
            ? "Thank you! We can't wait to celebrate with you 🎉"
            : "Thank you for letting us know. You'll be missed 💐"}
        </h3>
      )}
      <p>
        Your answer:{" "}
        <strong>
          {attending
            ? `Attending${invite.guestsCount > 1 ? ` (${invite.attendingCount} of ${invite.guestsCount} guests)` : ""}`
            : "Can't make it"}
        </strong>
      </p>
      {attending && invite.songRequest && (
        <p className="rsvp-song">🎵 Your song for the DJ: <strong>{invite.songRequest}</strong></p>
      )}
      {canChange && (
        <button type="button" className="btn-link" onClick={onChange}>
          Change my answer
        </button>
      )}
    </div>
  );
}

function RsvpChoices({ invite, submitting, onSubmit, onCancel }) {
  const [count, setCount] = useState(invite.attendingCount || invite.guestsCount);
  const [song, setSong] = useState(invite.songRequest || "");

  return (
    <div className="rsvp-choices">
      <p className="rsvp-question">Will you be joining us?</p>

      {invite.guestsCount > 1 && (
        <label className="rsvp-count">
          How many of you will come? (up to {invite.guestsCount})
          <select value={count} onChange={(e) => setCount(Number(e.target.value))} disabled={!!submitting}>
            {range(invite.guestsCount).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
      )}

      <label className="rsvp-song-input">
        🎵 A song you'd love the DJ to play <small>(optional)</small>
        <input
          type="text"
          value={song}
          onChange={(e) => setSong(e.target.value)}
          maxLength={200}
          placeholder="Song name and artist"
          disabled={!!submitting}
        />
      </label>

      <div className="rsvp-buttons">
        <button
          className="rsvp-btn rsvp-btn--yes"
          disabled={!!submitting}
          onClick={() => onSubmit({ status: "attending", attendingCount: count, songRequest: song.trim() })}
        >
          {submitting === "attending" ? "Saving..." : "🎉 Attending"}
        </button>
        <button
          className="rsvp-btn rsvp-btn--no"
          disabled={!!submitting}
          onClick={() => onSubmit({ status: "declined" })}
        >
          {submitting === "declined" ? "Saving..." : "Can't make it"}
        </button>
      </div>

      {onCancel && (
        <button type="button" className="btn-link" onClick={onCancel} disabled={!!submitting}>
          Keep my previous answer
        </button>
      )}
    </div>
  );
}

function InvitePage() {
  const { inviteCode } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(null); // "attending" | "declined" | null
  const [submitError, setSubmitError] = useState("");
  const [justResponded, setJustResponded] = useState(false);

  const fetchInvite = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await publicGET(`api/invites/${encodeURIComponent(inviteCode)}`);
      setData(result);
      // So the wedding page can fill in this guest's name, even when opened from the plain link.
      rememberInvite(result.wedding._id, inviteCode);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [inviteCode]);

  useEffect(() => {
    fetchInvite();
  }, [fetchInvite]);

  const submitRsvp = async (body) => {
    if (submitting) return;
    setSubmitting(body.status);
    setSubmitError("");
    try {
      const res = await publicPOST(`api/invites/${encodeURIComponent(inviteCode)}/rsvp`, body);
      setData((prev) => ({ ...prev, invite: res.invite }));
      setEditing(false);
      setJustResponded(true);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(null);
    }
  };

  if (loading) return <p className="page-status">Loading your invite...</p>;

  if (error?.status === 404 || error?.status === 400) {
    return (
      <NotFound
        title="Invite not found"
        message="This invite link is not valid. Please check it with the couple."
      />
    );
  }

  if (error) {
    return (
      <div className="page-status">
        <p>{error.message}</p>
        <button className="btn btn-primary" onClick={fetchInvite}>Try again</button>
      </div>
    );
  }

  const { invite, wedding } = data;
  const responded = invite.rsvpStatus !== "pending";
  const rsvpOpen = wedding.rsvpOpen !== false;
  const deadline = formatDate(wedding.rsvpDeadline);

  return (
    <div className="container">
      <InvitationCard template={wedding.cardTemplate} wedding={wedding} guestName={invite.name} />

      {invite.guestMessage && (
        <section className="guest-message">
          <p className="guest-message__label">A note for you</p>
          <p className="guest-message__text">{invite.guestMessage}</p>
          {wedding.coupleName && <p className="guest-message__from">— {wedding.coupleName}</p>}
        </section>
      )}

      <section className="rsvp-card">
        <h2>RSVP</h2>
        {deadline && rsvpOpen && (
          <p className="rsvp-deadline">
            Please reply by <strong>{deadline}</strong>. You can change your answer until then.
          </p>
        )}

        {!rsvpOpen && !responded ? (
          <p className="rsvp-deadline rsvp-deadline--closed">
            RSVPs closed on {deadline}. Please contact the couple directly.
          </p>
        ) : responded && !editing ? (
          <>
            <RsvpSummary
              invite={invite}
              justResponded={justResponded}
              canChange={rsvpOpen}
              onChange={() => {
                setEditing(true);
                setJustResponded(false);
              }}
            />
            {!rsvpOpen && (
              <p className="rsvp-deadline rsvp-deadline--closed">
                RSVPs closed on {deadline}. To change your answer, please contact the couple.
              </p>
            )}
          </>
        ) : (
          <RsvpChoices
            invite={invite}
            submitting={submitting}
            onSubmit={submitRsvp}
            onCancel={responded ? () => setEditing(false) : null}
          />
        )}

        {submitError && <p className="form-status form-status--error">{submitError}</p>}
      </section>

      <section className="invite-links">
        <h2>Celebrate with us 💝</h2>
        <p>Leave the couple a wish, pick a gift from their registry or let them know about a money gift.</p>
        <Link
          className="btn btn-primary"
          to={`/wedding/${wedding._id}?invite=${encodeURIComponent(inviteCode)}`}
        >
          Visit the wedding page
        </Link>
      </section>
    </div>
  );
}

export default InvitePage;

import { useState } from "react";
import { apiDELETE, apiPUT } from "../apis/service";
import { useConfirm } from "./modal";
import { useToast } from "./toast";

// Wishes saved before approval existed have no `approved` field and count as approved.
export const isPending = (wish) => wish.approved === false;

function WishItem({ wish, busy, onApprove, onHide, onDelete }) {
  const pending = isPending(wish);
  return (
    <li className={pending ? "wish--pending" : ""}>
      <p className="wish-message">"{wish.message}"</p>
      <p className="wish-meta">
        <strong>From:</strong> {wish.senderName || "-"} <br />
        {wish.relation && (
          <>
            <strong>Relation:</strong> {wish.relation} <br />
          </>
        )}
        <strong>Time:</strong> {new Date(wish.createdAt).toLocaleString()}
      </p>
      <div className="row-actions">
        {pending ? (
          <button className="btn btn-sm btn-primary" onClick={() => onApprove(wish)} disabled={busy}>
            {busy ? "..." : "✓ Approve"}
          </button>
        ) : (
          <button className="btn btn-sm btn-secondary" onClick={() => onHide(wish)} disabled={busy}>
            {busy ? "..." : "Hide from page"}
          </button>
        )}
        <button className="btn btn-sm btn-danger-outline" onClick={() => onDelete(wish)} disabled={busy}>
          Delete
        </button>
      </div>
    </li>
  );
}

function DashboardWishes({ wishes, onChange }) {
  const showToast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [busyId, setBusyId] = useState(null);

  const run = async (wish, action) => {
    setBusyId(wish._id);
    try {
      await action();
    } catch (err) {
      showToast(err.message, "error");
      if (err.status === 404) onChange((prev) => prev.filter((w) => w._id !== wish._id));
    } finally {
      setBusyId(null);
    }
  };

  const setApproved = (wish, approved) =>
    run(wish, async () => {
      const saved = await apiPUT(`api/dashboard/wishes/${wish._id}`, { approved });
      onChange((prev) => prev.map((w) => (w._id === saved._id ? saved : w)));
      showToast(approved ? "Wish approved, guests can now see it" : "Wish hidden from the wedding page");
    });

  const deleteWish = async (wish) => {
    const ok = await confirm({
      title: "Delete this wish?",
      message: "It will be removed for good. To only take it off the wedding page, use Hide instead.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    run(wish, async () => {
      await apiDELETE(`api/dashboard/wishes/${wish._id}`);
      onChange((prev) => prev.filter((w) => w._id !== wish._id));
      showToast("Wish deleted");
    });
  };

  if (!wishes || wishes.length === 0) {
    return <p>No wishes yet.</p>;
  }

  const pending = wishes.filter(isPending);
  const shown = wishes.filter((w) => !isPending(w));

  const list = (items) => (
    <ul className="dashboard-wishes">
      {items.map((wish) => (
        <WishItem
          key={wish._id}
          wish={wish}
          busy={busyId === wish._id}
          onApprove={(w) => setApproved(w, true)}
          onHide={(w) => setApproved(w, false)}
          onDelete={deleteWish}
        />
      ))}
    </ul>
  );

  return (
    <>
      <h3 className="wishes-heading">Waiting for approval ({pending.length})</h3>
      {pending.length > 0 ? (
        <>
          <p className="muted">Guests can't see these until you approve them.</p>
          {list(pending)}
        </>
      ) : (
        <p className="muted">Nothing to review 🎉</p>
      )}

      <h3 className="wishes-heading">On your wedding page ({shown.length})</h3>
      {shown.length > 0 ? list(shown) : <p className="muted">No approved wishes yet.</p>}

      {confirmDialog}
    </>
  );
}

export default DashboardWishes;

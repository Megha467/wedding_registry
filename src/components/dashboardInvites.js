import { useState } from "react";
import { apiDELETE, apiPOST, apiPUT } from "../apis/service";
import { Modal, useConfirm } from "./modal";
import { useToast } from "./toast";
import CopyButton from "./copyButton";
import {
  changedFields,
  downloadCsv,
  formatDateTime,
  formatShortDate,
  inviteUrl,
  isEmail,
} from "../utils/helpers";

const MAX_GUESTS = 20;

const FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "attending", label: "Attending" },
  { key: "declined", label: "Declined" },
];

const STATUS_LABELS = {
  pending: "Pending",
  attending: "Attending",
  declined: "Declined",
};

const EMPTY_INVITE = {
  name: "",
  email: "",
  phone: "",
  relation: "",
  guestsCount: 1,
  guestMessage: "",
  note: "",
};

const toForm = (invite) => ({
  name: invite.name || "",
  email: invite.email || "",
  phone: invite.phone || "",
  relation: invite.relation || "",
  guestsCount: invite.guestsCount ?? 1,
  guestMessage: invite.guestMessage || "",
  note: invite.note || "",
});

const validateInvite = (values) => {
  if (!values.name.trim()) return "Name is required";
  if (values.email.trim() && !isEmail(values.email.trim())) return "Email is not valid";
  const guests = Number(values.guestsCount);
  if (!Number.isInteger(guests) || guests < 1 || guests > MAX_GUESTS) {
    return `Number of guests must be between 1 and ${MAX_GUESTS}`;
  }
  return "";
};

const toPayload = (values) =>
  Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      key === "guestsCount" ? Number(value) : String(value).trim(),
    ])
  );

const range = (n) => Array.from({ length: n }, (_, i) => i + 1);

function InviteForm({ initial = EMPTY_INVITE, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setValues({ ...values, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const problem = validateInvite(values);
    if (problem) {
      setError(problem);
      return;
    }

    setSaving(true);
    try {
      const done = await onSubmit(values);
      if (done && !onCancel) setValues(EMPTY_INVITE);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form-grid" onSubmit={handleSubmit}>
      <label className="field">
        <span>Name *</span>
        <input name="name" value={values.name} onChange={handleChange} maxLength={100} required />
      </label>
      <label className="field">
        <span>Relation</span>
        <input
          name="relation"
          value={values.relation}
          onChange={handleChange}
          maxLength={50}
          placeholder="Friend, Cousin..."
        />
      </label>
      <label className="field">
        <span>Email</span>
        <input type="email" name="email" value={values.email} onChange={handleChange} />
      </label>
      <label className="field">
        <span>Phone</span>
        <input type="tel" name="phone" value={values.phone} onChange={handleChange} maxLength={30} />
      </label>
      <label className="field">
        <span>Number of guests</span>
        <input
          type="number"
          name="guestsCount"
          min="1"
          max={MAX_GUESTS}
          step="1"
          value={values.guestsCount}
          onChange={handleChange}
          required
        />
      </label>
      <label className="field field--wide">
        <span>Message for the guest <small>(shown on their invite and in the email)</small></span>
        <textarea
          name="guestMessage"
          value={values.guestMessage}
          onChange={handleChange}
          rows={2}
          maxLength={500}
          placeholder="e.g. We'd love you to sit with us at the family table!"
        />
      </label>
      <label className="field field--wide">
        <span>Private note <small>(only you can see this)</small></span>
        <textarea name="note" value={values.note} onChange={handleChange} rows={2} maxLength={500} />
      </label>
      <div className="form-actions field--wide">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Saving..." : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
        {error && <p className="form-status form-status--error">{error}</p>}
      </div>
    </form>
  );
}

function RsvpForm({ invite, onSubmit, onCancel }) {
  const [status, setStatus] = useState(invite.rsvpStatus);
  const [count, setCount] = useState(invite.attendingCount || invite.guestsCount);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSubmit({
        rsvpStatus: status,
        ...(status === "attending" ? { attendingCount: Number(count) } : {}),
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rsvp-form">
      <p className="muted">Record an answer {invite.name} gave you in person or by phone.</p>
      <div className="choice-group" role="radiogroup">
        {Object.entries(STATUS_LABELS).map(([key, label]) => (
          <label key={key} className={`choice ${status === key ? "choice--active" : ""}`}>
            <input
              type="radio"
              name="rsvpStatus"
              value={key}
              checked={status === key}
              onChange={() => setStatus(key)}
            />
            {label}
          </label>
        ))}
      </div>

      {status === "attending" && (
        <label className="field">
          <span>Guests attending (of {invite.guestsCount})</span>
          <select value={count} onChange={(e) => setCount(e.target.value)}>
            {range(invite.guestsCount).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Saving..." : "Save RSVP"}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        {error && <p className="form-status form-status--error">{error}</p>}
      </div>
    </form>
  );
}

const exportGuestList = (invites, wedding) => {
  const rows = [
    [
      "Name",
      "Relation",
      "Email",
      "Phone",
      "Guests invited",
      "RSVP",
      "Guests attending",
      "Replied on",
      "Invite emailed on",
      "Song request",
      "Message for the guest",
      "Private note",
      "Invite link",
    ],
    ...invites.map((i) => [
      i.name,
      i.relation,
      i.email,
      i.phone,
      i.guestsCount,
      STATUS_LABELS[i.rsvpStatus] || i.rsvpStatus,
      i.rsvpStatus === "attending" ? i.attendingCount : 0,
      i.respondedAt ? formatDateTime(i.respondedAt) : "",
      i.emailSentAt ? formatDateTime(i.emailSentAt) : "",
      i.songRequest,
      i.guestMessage,
      i.note,
      inviteUrl(i.inviteCode),
    ]),
  ];
  const name = (wedding.title || "").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-");
  downloadCsv(`${name || "wedding"}-guest-list.csv`, rows);
};

function DashboardInvites({ invites, wedding, stats, onChange }) {
  const showToast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [filter, setFilter] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [settingRsvp, setSettingRsvp] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [sendingAll, setSendingAll] = useState(false);

  const replaceInvite = (invite) =>
    onChange((prev) => prev.map((i) => (i._id === invite._id ? invite : i)));

  const unsent = invites.filter((i) => i.email && !i.emailSentAt);

  const sendEmail = async (invite) => {
    if (invite.emailSentAt) {
      const ok = await confirm({
        title: "Send the invite again?",
        message: `${invite.name} was already emailed on ${formatShortDate(invite.emailSentAt)}. Send it to ${invite.email} again?`,
        confirmLabel: "Send again",
      });
      if (!ok) return;
    }

    setBusyId(invite._id);
    try {
      replaceInvite(await apiPOST(`api/dashboard/invites/${invite._id}/send`));
      showToast(`Invite emailed to ${invite.name}`);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const sendAllUnsent = async () => {
    const ok = await confirm({
      title: `Email ${unsent.length} ${unsent.length === 1 ? "invite" : "invites"}?`,
      message: "Everyone with an email address who hasn't been emailed yet will get their invitation card and RSVP link.",
      confirmLabel: "Send emails",
    });
    if (!ok) return;

    setSendingAll(true);
    try {
      const { sent, failed } = await apiPOST("api/dashboard/invites/send-unsent");
      const byId = new Map(sent.map((i) => [i._id, i]));
      onChange((prev) => prev.map((i) => byId.get(i._id) || i));

      if (failed.length === 0) {
        showToast(`Sent ${sent.length} ${sent.length === 1 ? "invite" : "invites"} ✉️`);
      } else {
        showToast(
          `Sent ${sent.length}, failed ${failed.length} (${failed.map((f) => f.name).join(", ")}): ${failed[0].error}`,
          "error"
        );
      }
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSendingAll(false);
    }
  };

  const addInvite = async (values) => {
    const payload = toPayload(values);
    Object.keys(payload).forEach((key) => payload[key] === "" && delete payload[key]);

    const invite = await apiPOST("api/dashboard/invites", payload);
    onChange((prev) => [invite, ...prev]);
    showToast(`Invite created for ${invite.name}`);
    return true;
  };

  const saveEdit = async (values) => {
    const updates = changedFields(values, toForm(editing));
    if (Object.keys(updates).length === 0) {
      setEditing(null);
      return true;
    }
    replaceInvite(await apiPUT(`api/dashboard/invites/${editing._id}`, toPayload(updates)));
    setEditing(null);
    showToast("Invite updated");
    return true;
  };

  const saveRsvp = async (rsvp) => {
    replaceInvite(await apiPUT(`api/dashboard/invites/${settingRsvp._id}`, rsvp));
    setSettingRsvp(null);
    showToast("RSVP updated");
  };

  const deleteInvite = async (invite) => {
    const ok = await confirm({
      title: "Delete this invite?",
      message: `The invite for ${invite.name} will be removed and their link will stop working.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;

    setBusyId(invite._id);
    try {
      await apiDELETE(`api/dashboard/invites/${invite._id}`);
      onChange((prev) => prev.filter((i) => i._id !== invite._id));
      showToast(`Deleted invite for ${invite.name}`);
    } catch (err) {
      showToast(err.message, "error");
      if (err.status === 404) onChange((prev) => prev.filter((i) => i._id !== invite._id));
    } finally {
      setBusyId(null);
    }
  };

  const visible = filter === "all" ? invites : invites.filter((i) => i.rsvpStatus === filter);

  return (
    <div className="dashboard-card">
      <div className="card-header">
        <h2>✉️ Invites</h2>
        <div className="card-header__actions">
          {unsent.length > 0 && (
            <button className="btn btn-secondary" onClick={sendAllUnsent} disabled={sendingAll}>
              {sendingAll ? "Sending..." : `📧 Email all unsent (${unsent.length})`}
            </button>
          )}
          {invites.length > 0 && (
            <button className="btn btn-secondary" onClick={() => exportGuestList(invites, wedding)}>
              ⬇ Export guest list
            </button>
          )}
          <button className="btn btn-primary" onClick={() => setShowAdd((v) => !v)}>
            {showAdd ? "Close" : "+ Add invite"}
          </button>
        </div>
      </div>

      {showAdd && (
        <div className="inline-panel">
          <InviteForm submitLabel="Create invite" onSubmit={addInvite} />
        </div>
      )}

      <p className="summary-line">
        <strong>{stats.guestsAttending}</strong> of <strong>{stats.guestsInvited}</strong> guests attending
        {stats.pending > 0 && <> · {stats.pending} {stats.pending === 1 ? "invite" : "invites"} awaiting a reply</>}
      </p>

      <div className="filter-chips">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            className={`chip ${filter === f.key ? "chip--active" : ""}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label} ({f.key === "all" ? stats.total : stats[f.key]})
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="muted">
          {invites.length === 0
            ? "No invites yet. Add a guest with their email above, then send them their invitation card."
            : "No invites match this filter."}
        </p>
      ) : (
        <div className="table-scroll">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Relation</th>
                <th>Contact</th>
                <th>Guests</th>
                <th>RSVP</th>
                <th>Attending</th>
                <th>Emailed</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((invite) => {
                const busy = busyId === invite._id;
                return (
                  <tr key={invite._id}>
                    <td>
                      <strong>{invite.name}</strong>
                      {invite.note && <div className="cell-note">{invite.note}</div>}
                    </td>
                    <td>{invite.relation || "-"}</td>
                    <td className="cell-contact">
                      {invite.email && <div>{invite.email}</div>}
                      {invite.phone && <div>{invite.phone}</div>}
                      {!invite.email && !invite.phone && "-"}
                    </td>
                    <td>{invite.guestsCount}</td>
                    <td>
                      <span className={`badge badge--${invite.rsvpStatus}`}>
                        {STATUS_LABELS[invite.rsvpStatus] || invite.rsvpStatus}
                      </span>
                    </td>
                    <td>
                      {invite.rsvpStatus === "attending" ? invite.attendingCount : "-"}
                      {invite.songRequest && (
                        <div className="cell-note" title="Song request for the DJ">🎵 {invite.songRequest}</div>
                      )}
                    </td>
                    <td className="cell-sent">
                      {invite.emailSentAt ? (
                        <span title={formatDateTime(invite.emailSentAt)}>
                          ✓ {formatShortDate(invite.emailSentAt)}
                          {invite.emailSentCount > 1 && <small> ({invite.emailSentCount}×)</small>}
                        </span>
                      ) : invite.email ? (
                        <span className="muted-text">Not yet</span>
                      ) : (
                        <span className="muted-text" title="Add an email address to send the invite">No email</span>
                      )}
                    </td>
                    <td>
                      <div className="row-actions">
                        <CopyButton
                          text={inviteUrl(invite.inviteCode)}
                          label="Copy link"
                          className="btn btn-sm btn-secondary"
                        />
                        {invite.email && (
                          <button
                            className="btn btn-sm btn-primary"
                            onClick={() => sendEmail(invite)}
                            disabled={busy || sendingAll}
                          >
                            {busy ? "..." : invite.emailSentAt ? "Resend" : "Send email"}
                          </button>
                        )}
                        <button className="btn btn-sm btn-secondary" onClick={() => setSettingRsvp(invite)} disabled={busy}>
                          Set RSVP
                        </button>
                        <button className="btn btn-sm btn-secondary" onClick={() => setEditing(invite)} disabled={busy}>
                          Edit
                        </button>
                        <button className="btn btn-sm btn-danger-outline" onClick={() => deleteInvite(invite)} disabled={busy}>
                          {busy ? "..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal title={`Edit invite for ${editing.name}`} onClose={() => setEditing(null)}>
          <InviteForm
            initial={toForm(editing)}
            submitLabel="Save changes"
            onSubmit={saveEdit}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {settingRsvp && (
        <Modal title={`RSVP for ${settingRsvp.name}`} onClose={() => setSettingRsvp(null)}>
          <RsvpForm invite={settingRsvp} onSubmit={saveRsvp} onCancel={() => setSettingRsvp(null)} />
        </Modal>
      )}

      {confirmDialog}
    </div>
  );
}

export default DashboardInvites;

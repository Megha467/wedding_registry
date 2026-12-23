import { useState } from "react";
import { apiPUT } from "../apis/service";
import { browserTimeZone, changedFields, timeZoneOptions, toDateInput } from "../utils/helpers";
import InvitationCard, { CARD_TEMPLATES } from "./invitationCard";

const toForm = (wedding) => ({
  title: wedding.title || "",
  date: toDateInput(wedding.date),
  time: wedding.time || "",
  timeZone: wedding.timeZone || "",
  venue: wedding.venue || "",
  description: wedding.description || "",
  cardTemplate: wedding.cardTemplate || "floral",
  rsvpDeadline: toDateInput(wedding.rsvpDeadline),
});

// A wedding without a time zone yet starts with the browser's, saved with the next save.
const initialForm = (wedding) => {
  const form = toForm(wedding);
  return form.timeZone ? form : { ...form, timeZone: browserTimeZone() };
};

function DashboardWedding({ wedding, couple, onSaved }) {
  const [form, setForm] = useState(() => initialForm(wedding));
  const [zones] = useState(() => {
    const options = timeZoneOptions();
    return form.timeZone && !options.includes(form.timeZone) ? [form.timeZone, ...options] : options;
  });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null); // { type, message }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setStatus(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    if (!form.title.trim()) {
      setStatus({ type: "error", message: "Title is required" });
      return;
    }
    if (form.rsvpDeadline && form.date && form.rsvpDeadline > form.date) {
      setStatus({ type: "error", message: "The RSVP deadline must be on or before the wedding date" });
      return;
    }

    const updates = changedFields(form, toForm(wedding));
    if (Object.keys(updates).length === 0) {
      setStatus({ type: "success", message: "Nothing to save, everything is up to date." });
      return;
    }

    setSaving(true);
    try {
      const saved = await apiPUT("api/dashboard/wedding", updates);
      onSaved(saved);
      setForm(toForm(saved));
      setStatus({ type: "success", message: "Wedding details saved ✓" });
    } catch (err) {
      setStatus({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="dashboard-card">
      <h2>💒 Wedding details</h2>
      <p className="muted">These details appear on your public wedding page and on invites.</p>

      <form className="form-grid" onSubmit={handleSubmit}>
        <label className="field field--wide">
          <span>Title *</span>
          <input name="title" value={form.title} onChange={handleChange} maxLength={150} required />
        </label>

        <label className="field">
          <span>Date</span>
          <input type="date" name="date" value={form.date} onChange={handleChange} />
        </label>

        <label className="field">
          <span>Time</span>
          <input type="time" name="time" value={form.time} onChange={handleChange} />
        </label>

        <label className="field">
          <span>Time zone</span>
          <select name="timeZone" value={form.timeZone} onChange={handleChange}>
            <option value="">Not set</option>
            {zones.map((zone) => (
              <option key={zone} value={zone}>{zone.replace(/_/g, " ")}</option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Venue</span>
          <input
            name="venue"
            value={form.venue}
            onChange={handleChange}
            placeholder="e.g. The Grand Palace, Jaipur"
          />
        </label>

        <label className="field field--wide">
          <span>Description</span>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={4}
            placeholder="A note for your guests: schedule, dress code, directions..."
          />
        </label>

        <label className="field">
          <span>RSVP deadline</span>
          <input type="date" name="rsvpDeadline" value={form.rsvpDeadline} onChange={handleChange} />
          <small className="field-hint">
            Guests can reply or change their answer until the end of this day. Leave empty for no deadline.
          </small>
        </label>

        <fieldset className="field field--wide template-picker">
          <legend>Invitation card design</legend>
          <small className="field-hint">Guests see this card on their invite page and in the invite email.</small>
          <div className="template-grid">
            {CARD_TEMPLATES.map((t) => (
              <label
                key={t.key}
                className={`template-option ${form.cardTemplate === t.key ? "template-option--active" : ""}`}
              >
                <input
                  type="radio"
                  name="cardTemplate"
                  value={t.key}
                  checked={form.cardTemplate === t.key}
                  onChange={handleChange}
                />
                <InvitationCard
                  preview
                  template={t.key}
                  wedding={{ ...form, coupleName: couple?.coupleName }}
                />
                <span className="template-option__label">{t.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="form-actions field--wide">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save details"}
          </button>
          {status && <p className={`form-status form-status--${status.type}`}>{status.message}</p>}
        </div>
      </form>
    </div>
  );
}

export default DashboardWedding;

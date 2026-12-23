import { useState } from "react";
import { publicPOST } from "../apis/service";
import { formatPrice } from "../utils/helpers";

const MAX_MESSAGE = 500;

// An invited guest starts with their name and relation filled in (they can still edit them).
const emptyForm = (guest) => ({
  senderName: guest?.name || "",
  relation: guest?.relation || "",
  amount: "",
  message: "",
});

// The guest tells the couple how much they plan to give at the wedding.
// No payment happens here; only the couple sees what was entered.
function MoneyGiftForm({ weddingId, guest }) {
  const [form, setForm] = useState(() => emptyForm(guest));
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setStatus(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const amount = Number(form.amount);
    if (!form.senderName.trim()) {
      setStatus({ type: "error", message: "Please enter your name" });
      return;
    }
    if (!form.amount || !Number.isFinite(amount) || amount < 1) {
      setStatus({ type: "error", message: "Please enter an amount of 1 or more" });
      return;
    }

    setLoading(true);
    try {
      await publicPOST(`api/wedding/${weddingId}/money-gifts`, {
        senderName: form.senderName.trim(),
        relation: form.relation.trim(),
        amount,
        message: form.message.trim(),
      });
      setForm(emptyForm(guest));
      setStatus({
        type: "success",
        message: `Thank you! The couple will know to expect your gift of ${formatPrice(amount)} 💝`,
      });
    } catch (err) {
      setStatus({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="wish-form">
      <p className="money-gift__intro">
        If you'd rather give money than a registry gift, let the couple know how much you plan to
        give at the wedding. Nothing is paid here.
      </p>

      <input
        name="senderName"
        placeholder="Your Name"
        value={form.senderName}
        onChange={handleChange}
        maxLength={100}
        required
      />

      <input
        name="relation"
        placeholder="Relation (Friend, Cousin, etc.)"
        value={form.relation}
        onChange={handleChange}
        maxLength={50}
      />

      <input
        type="number"
        name="amount"
        placeholder="Amount"
        min="1"
        step="any"
        inputMode="decimal"
        value={form.amount}
        onChange={handleChange}
        required
      />

      <textarea
        name="message"
        placeholder="A message with your gift (optional)"
        value={form.message}
        onChange={handleChange}
        maxLength={MAX_MESSAGE}
      />

      <button type="submit" disabled={loading}>
        {loading ? "Sending..." : "Let the couple know"}
      </button>
      <small className="char-count">Only the couple will see your name and amount.</small>
      {status && <p className={`form-status form-status--${status.type}`}>{status.message}</p>}
    </form>
  );
}

export default MoneyGiftForm;

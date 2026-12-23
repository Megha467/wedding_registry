import { useState } from "react";
import { apiDELETE } from "../apis/service";
import { useConfirm } from "./modal";
import { useToast } from "./toast";
import { downloadCsv, formatDateTime, formatPrice } from "../utils/helpers";

const exportMoneyGifts = (moneyGifts) =>
  downloadCsv("money-gifts.csv", [
    ["Name", "Relation", "Amount", "Message", "Sent on"],
    ...moneyGifts.map((g) => [g.senderName, g.relation, g.amount, g.message, formatDateTime(g.createdAt)]),
  ]);

// Money guests said they'll give at the wedding (nothing is paid through the app).
function DashboardMoneyGifts({ moneyGifts, onChange }) {
  const showToast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [busyId, setBusyId] = useState(null);

  const total = moneyGifts.reduce((sum, g) => sum + (g.amount || 0), 0);

  const deleteMoneyGift = async (gift) => {
    const ok = await confirm({
      title: "Delete this entry?",
      message: `${gift.senderName}'s money gift of ${formatPrice(gift.amount)} will be removed from this list.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;

    setBusyId(gift._id);
    try {
      await apiDELETE(`api/dashboard/money-gifts/${gift._id}`);
      onChange((prev) => prev.filter((g) => g._id !== gift._id));
      showToast("Entry deleted");
    } catch (err) {
      showToast(err.message, "error");
      if (err.status === 404) onChange((prev) => prev.filter((g) => g._id !== gift._id));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="dashboard-card">
      <div className="card-header">
        <h2>💌 Money gifts</h2>
        {moneyGifts.length > 0 && (
          <div className="card-header__actions">
            <button className="btn btn-secondary" onClick={() => exportMoneyGifts(moneyGifts)}>
              ⬇ Export
            </button>
          </div>
        )}
      </div>

      <p className="muted">
        Guests who'd rather give money tell you here how much they plan to give at the wedding.
        Only you can see this.
      </p>

      {moneyGifts.length === 0 ? (
        <p className="muted">No money gifts yet.</p>
      ) : (
        <>
          <p className="summary-line">
            <strong>{moneyGifts.length}</strong> {moneyGifts.length === 1 ? "guest" : "guests"} ·{" "}
            <strong>{formatPrice(total)}</strong> in total
          </p>
          <div className="table-scroll">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Relation</th>
                  <th>Amount</th>
                  <th>Sent on</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {moneyGifts.map((gift) => (
                  <tr key={gift._id}>
                    <td>
                      <strong>{gift.senderName}</strong>
                      {gift.message && <div className="cell-note">{gift.message}</div>}
                    </td>
                    <td>{gift.relation || "-"}</td>
                    <td>{formatPrice(gift.amount)}</td>
                    <td>{formatDateTime(gift.createdAt)}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-danger-outline"
                        onClick={() => deleteMoneyGift(gift)}
                        disabled={busyId === gift._id}
                      >
                        {busyId === gift._id ? "..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {confirmDialog}
    </div>
  );
}

export default DashboardMoneyGifts;

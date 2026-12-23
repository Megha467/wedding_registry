import { formatWhen } from "../utils/helpers";
import "../styles/invite/invitationCard.css";

// Keep the keys in sync with the backend's src/utils/cardTemplates.js
// (the invite email uses the same designs).
export const CARD_TEMPLATES = [
  { key: "floral", label: "Floral", ornament: "🌸 ✿ 🌸" },
  { key: "classic", label: "Classic Gold", ornament: "❦" },
  { key: "minimal", label: "Minimal", ornament: "—" },
  { key: "royal", label: "Royal", ornament: "✦ ✧ ✦" },
];

const templateFor = (key) => CARD_TEMPLATES.find((t) => t.key === key) || CARD_TEMPLATES[0];

// The invitation card guests see. `preview` is the small version used in the template picker.
function InvitationCard({ template, wedding, guestName, preview = false }) {
  const design = templateFor(template);
  const names = wedding.coupleName || wedding.title || "Our Wedding";
  const when = formatWhen(wedding);

  return (
    <div className={`inv-card inv-card--${design.key} ${preview ? "inv-card--preview" : ""}`}>
      <div className="inv-card__inner">
        <p className="inv-card__ornament" aria-hidden="true">{design.ornament}</p>
        <p className="inv-card__eyebrow">
          {guestName ? `Dear ${guestName}, you're invited to the wedding of` : "You're invited to the wedding of"}
        </p>
        <h1 className="inv-card__names">{names}</h1>
        {wedding.coupleName && wedding.title && !preview && (
          <p className="inv-card__title">{wedding.title}</p>
        )}
        <div className="inv-card__divider" />
        {when && <p className="inv-card__when">{when}</p>}
        {wedding.venue && <p className="inv-card__venue">{wedding.venue}</p>}
        {wedding.description && (
          <p className="inv-card__description">{wedding.description}</p>
        )}
      </div>
    </div>
  );
}

export default InvitationCard;

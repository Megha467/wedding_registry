import { useParams, useSearchParams } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import WishForm from "../components/wishForm";
import WishList from "../components/wishList";
import GiftList from "../components/giftList";
import MoneyGiftForm from "../components/moneyGiftForm";
import NotFound from "../components/notFound";
import { publicGET } from "../apis/service";
import { forgetInvite, formatWhen, rememberInvite, rememberedInvite } from "../utils/helpers";
import "../styles/publicDashboard/WeddingPage.css";

function WeddingHero({ wedding }) {
  const date = formatWhen(wedding);
  return (
    <div className="hero">
      <p className="hero-eyebrow">💍 You're invited to celebrate</p>
      <h1>{wedding.coupleName || wedding.title}</h1>
      {wedding.coupleName && wedding.title && <p className="hero-title">{wedding.title}</p>}
      {(date || wedding.venue) && (
        <p className="hero-date">
          {date}
          {date && wedding.venue && " · "}
          {wedding.venue}
        </p>
      )}
      {wedding.description && <p className="hero-description">{wedding.description}</p>}
    </div>
  );
}

// The invited guest viewing the page ({ name, relation }), found from ?invite=CODE
// or the invite this browser opened before. null for anyone else.
const loadGuest = async (weddingId, codeFromLink) => {
  const code = codeFromLink || rememberedInvite(weddingId);
  if (!code) return null;
  try {
    const { invite, wedding } = await publicGET(`api/invites/${encodeURIComponent(code)}`);
    if (wedding._id !== weddingId) return null;
    rememberInvite(weddingId, code);
    return { name: invite.name, relation: invite.relation || "" };
  } catch (err) {
    if (err.status === 404 || err.status === 400) forgetInvite(weddingId);
    return null; // the page works fine without it
  }
};

function WeddingPage() {
  const { weddingId } = useParams();
  const [searchParams] = useSearchParams();
  const inviteCode = searchParams.get("invite");

  const [wedding, setWedding] = useState(null);
  const [gifts, setGifts] = useState([]);
  const [wishes, setWishes] = useState([]);
  const [guest, setGuest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchWedding = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, guestInfo] = await Promise.all([
        publicGET(`api/wedding/${weddingId}`),
        loadGuest(weddingId, inviteCode),
      ]);
      setGuest(guestInfo);
      setWedding(data.wedding);
      setGifts(data.gifts || []);
      setWishes(data.wishes || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [weddingId, inviteCode]);

  useEffect(() => {
    fetchWedding();
  }, [fetchWedding]);

  if (loading) return <p className="page-status">Loading...</p>;

  if (error?.status === 404 || error?.status === 400) {
    return (
      <NotFound
        title="Wedding not found"
        message="This link doesn't match any wedding. Please check it with the couple."
      />
    );
  }

  if (error) {
    return (
      <div className="page-status">
        <p>{error.message}</p>
        <button className="btn btn-primary" onClick={fetchWedding}>Try again</button>
      </div>
    );
  }

  return (
    <div className="container">
      <WeddingHero wedding={wedding} />

      <section>
        <h2>Send Your Wishes ❤️</h2>
        <WishForm weddingId={weddingId} guest={guest} />
      </section>

      <section>
        <h2>Wishes Received ✨</h2>
        <WishList wishes={wishes} />
      </section>

      <section>
        <h2>Gift Registry 🎁</h2>
        <GiftList weddingId={weddingId} gifts={gifts} setGifts={setGifts} guestName={guest?.name} />
      </section>

      <section>
        <h2>Prefer to give money? 💌</h2>
        <MoneyGiftForm weddingId={weddingId} guest={guest} />
      </section>
    </div>
  );
}

export default WeddingPage;

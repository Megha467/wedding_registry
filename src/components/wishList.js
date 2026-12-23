function WishList({ wishes }) {
  if (!wishes.length)
    return <p>No wishes yet. Be the first to send one 💌</p>;

  return (
    <ul className="wish-list">
      {wishes.map((wish) => (
        <li key={wish._id}>
          <p>{wish.message}</p>
          <small>— Anonymous</small>
        </li>
      ))}
    </ul>
  );
}

export default WishList;

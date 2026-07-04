export default function InfoPanel({ kicker, title, body }) {
  return (
    <article className="info-panel">
      <p>{kicker}</p>
      <h2>{title}</h2>
      <span />
      <p>{body}</p>
    </article>
  );
}

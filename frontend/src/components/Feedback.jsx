export default function Feedback({ error, message }) {
  if (error)
    return (
      <p className="error" role="alert">
        {error}
      </p>
    );
  if (message) return <p role="status">{message}</p>;
  return null;
}

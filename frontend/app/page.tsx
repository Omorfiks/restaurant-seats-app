import Link from "next/link";

export default function HomePage() {
  return (
    <main className="container">
      <div className="card">
        <h2>Restaurant Seats — MVP</h2>
        <p className="muted">
          Выберите режим: клиент (карта) или организация (панель оператора).
        </p>
        <div className="row">
          <Link className="btn" href="/client">
            Я клиент
          </Link>
          <Link className="btn secondary" href="/operator">
            Я организация (оператор)
          </Link>
        </div>
      </div>
    </main>
  );
}


























import { experiments } from "@/lib/mock-data";

export default function ExperimentsPage() {
  return (
    <section>
      <h1 className="page-title">실험 목록 화면</h1>
      <p className="page-description">
        DB 대신 코드에 넣은 실험 데이터를 목록 형태로 보여주는 화면입니다.
      </p>

      <div className="list">
        {experiments.map((experiment) => (
          <article key={experiment.id} className="card">
            <div className="row">
              <strong>{experiment.title}</strong>
              <span className="chip">{experiment.status}</span>
            </div>
            <p className="card-title" style={{ marginTop: 8 }}>
              {experiment.id} · {experiment.model}
            </p>
            <p style={{ fontSize: 13, color: "var(--muted)" }}>{experiment.createdAt}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

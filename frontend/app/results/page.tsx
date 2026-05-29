import { metricCards } from "@/lib/mock-data";

export default function ResultsPage() {
  return (
    <section>
      <h1 className="page-title">결과 수치 화면</h1>
      <p className="page-description">
        계산 결과도 API 대신 코드 상수로 구성해 수치 카드 형태로 표시합니다.
      </p>

      <div className="grid-3" style={{ marginBottom: 12 }}>
        {metricCards.map((metric) => (
          <div key={metric.label} className="card">
            <p className="card-title">{metric.label}</p>
            <p className="card-value">{metric.value}</p>
            <span className="chip">{metric.delta}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <p className="card-title">비교 영역 (placeholder)</p>
        <p>차트/테이블은 추후 단계적으로 추가하면 됩니다.</p>
      </div>
    </section>
  );
}

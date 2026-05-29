import Link from "next/link";
import {
  detectionTechniques,
  experiments,
  llmTechniques,
  metricCards,
} from "@/lib/mock-data";

export default function Home() {
  return (
    <section>
      <h1 className="page-title">모델 실험 대시보드</h1>
      <p className="page-description">
        API 없이 코드 상수 데이터로만 연결된 프론트엔드 프로토타입입니다.
      </p>

      <div className="grid-2" style={{ marginBottom: 18 }}>
        <Link href="/test" className="card">
          <p className="card-title">테스트</p>
          <p className="card-value">테스트 화면</p>
        </Link>
        <Link href="/experiments" className="card">
          <p className="card-title">실험 목록</p>
          <p className="card-value">실험 목록 화면</p>
        </Link>
      </div>

      <div className="grid-3">
        <div className="card">
          <p className="card-title">LLM 기법</p>
          <p className="card-value">{llmTechniques.length}개</p>
        </div>
        <div className="card">
          <p className="card-title">Detection 기법</p>
          <p className="card-value">{detectionTechniques.length}개</p>
        </div>
        <div className="card">
          <p className="card-title">메트릭 카드</p>
          <p className="card-value">{metricCards.length}개</p>
        </div>
        <div className="card">
          <p className="card-title">실험 데이터</p>
          <p className="card-value">{experiments.length}건</p>
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";
import { detectionModelOptions, detectionTechniques } from "@/lib/mock-data";

export default function DetectionTestPage() {
  const firstModel = detectionModelOptions[0];

  return (
    <section>
      <Link href="/test" className="card-title">
        ← 테스트 선택으로 돌아가기
      </Link>

      <h1 className="page-title" style={{ marginTop: 12 }}>
        Detection 테스트
      </h1>
      <p className="page-description">
        객체 탐지 모델은 LLM과 입력/출력 형태가 달라 별도 테스트 화면에서
        관리합니다.
      </p>

      <div className="card" style={{ marginTop: 16, marginBottom: 16 }}>
        <p className="card-title">테스트할 Detection 모델</p>
        <label htmlFor="test-detection-model" className="field-label">
          사용할 detection 체크포인트를 선택합니다.
        </label>
        <select
          id="test-detection-model"
          className="select-input"
          defaultValue={firstModel?.id}
        >
          {detectionModelOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
        {firstModel && (
          <p
            style={{
              fontSize: 13,
              color: "var(--muted)",
              marginTop: 10,
              fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
              wordBreak: "break-all",
            }}
          >
            {firstModel.modelId}
          </p>
        )}
        <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 14 }}>
          Detection 백엔드 로더가 연결되면 이 화면에서 이미지 입력과 박스 결과
          확인을 붙일 수 있습니다.
        </p>
      </div>

      <div className="list">
        {detectionTechniques.map((technique) => (
          <div key={technique.id} className="card row">
            <div>
              <p>{technique.name}</p>
              <p className="card-title">{technique.category}</p>
              <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>
                {technique.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

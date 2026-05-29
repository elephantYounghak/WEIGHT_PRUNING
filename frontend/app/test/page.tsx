import Link from "next/link";

export default function TestPage() {
  return (
    <section>
      <h1 className="page-title">테스트</h1>
      <p className="page-description">
        테스트할 모델 도메인을 선택합니다. LLM과 Detection은 로드 방식과
        결과 형태가 달라 별도 화면으로 분리했습니다.
      </p>

      <div className="grid-2">
        <Link href="/test/llm" className="card technique-card">
          <p className="card-title">LLM</p>
          <p className="card-value">LLM 테스트</p>
          <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 8 }}>
            Hugging Face causal LM 로드, 구조 확인, LASER 같은 LLM 기법을
            테스트합니다.
          </p>
        </Link>

        <Link href="/test/detection" className="card technique-card">
          <p className="card-title">Detection</p>
          <p className="card-value">Detection 테스트</p>
          <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 8 }}>
            객체 탐지 모델 로드, 이미지 입력, 박스/스코어 기반 결과 확인을
            위한 공간입니다.
          </p>
        </Link>
      </div>
    </section>
  );
}

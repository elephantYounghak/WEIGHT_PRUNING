"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { OnnxNetworkTree } from "@/components/OnnxNetworkTree";
import { loadLlmModel } from "@/api/api";
import type { LoadModelResult } from "@/api/api";
import { llmModelOptions, llmTechniques } from "@/lib/mock-data";

function formatParamCount(value?: number | null): string {
  if (value == null) return "-";
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(2)}K`;
  return value.toLocaleString();
}

export default function LlmTestPage() {
  const [selectedModelKey, setSelectedModelKey] = useState(
    () => llmModelOptions[0]?.id ?? "",
  );
  const [loadPhase, setLoadPhase] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [loadMessage, setLoadMessage] = useState<string | null>(null);
  const [loadedModel, setLoadedModel] = useState<LoadModelResult | null>(null);
  const [selectedTechniqueId, setSelectedTechniqueId] = useState<string | null>(
    "laser",
  );

  const selectedModel = useMemo(
    () => llmModelOptions.find((m) => m.id === selectedModelKey),
    [selectedModelKey],
  );

  const network = loadedModel?.llm_model_state.network;
  const hasNetwork = Object.keys(network?.tree ?? {}).length > 0;

  async function handleLoad() {
    if (!selectedModel) return;
    setLoadPhase("loading");
    setLoadMessage(null);
    setLoadedModel(null);
    try {
      const result = await loadLlmModel(selectedModel.modelId);
      setLoadPhase("success");
      setLoadedModel(result);
      setLoadMessage(
        `로드 완료: ${result.model_id} (${result.llm_model_state.model_class})`,
      );
    } catch (e) {
      setLoadPhase("error");
      setLoadMessage(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <section className="llm-test-shell">
      <Link href="/test" className="back-link">
        ← 테스트 선택으로 돌아가기
      </Link>

      <div className="llm-hero">
        <div className="llm-hero-top">
          <div className="llm-hero-text">
            <span className="llm-hero-eyebrow">TEST · LLM</span>
            <h1 className="llm-hero-title">LLM 테스트 워크스페이스</h1>
            <p className="llm-hero-sub">
              모델을 로드하고 기법을 선택한 뒤, ONNX 모듈 트리로 구조를 탐색합니다.
            </p>
          </div>
          <div className="llm-hero-meta">
            <span className={`status-pill ${loadedModel ? "ok" : ""}`}>
              <span className="status-dot" />
              {loadedModel ? "모델 로드됨" : "대기 중"}
            </span>
            {loadedModel && (
              <>
                <span className="status-pill subtle">
                  {loadedModel.llm_model_state.model_class}
                </span>
                <span className="hero-stat">
                  <span className="hero-stat-label">Params</span>
                  <strong className="hero-stat-value">
                    {formatParamCount(
                      loadedModel.llm_model_state.summary?.total_params,
                    )}
                  </strong>
                </span>
              </>
            )}
          </div>
        </div>

        <div className="llm-hero-toolbar">
          <label htmlFor="test-llm-model" className="llm-hero-toolbar-label">
            체크포인트
          </label>
          <select
            id="test-llm-model"
            className="select-input llm-hero-select"
            value={selectedModelKey}
            onChange={(e) => {
              setSelectedModelKey(e.target.value);
              setLoadPhase("idle");
              setLoadMessage(null);
              setLoadedModel(null);
            }}
          >
            {llmModelOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          {selectedModel && (
            <span className="llm-hero-model-id" title={selectedModel.modelId}>
              {selectedModel.modelId}
            </span>
          )}
          <button
            type="button"
            className="btn btn-primary llm-hero-load-btn"
            disabled={!selectedModel || loadPhase === "loading"}
            onClick={() => void handleLoad()}
          >
            {loadPhase === "loading" ? "로드 중…" : "모델 로드"}
          </button>
          {loadMessage && (
            <span
              className={`load-status llm-hero-load-status ${
                loadPhase === "success"
                  ? "ok"
                  : loadPhase === "error"
                    ? "err"
                    : ""
              }`}
            >
              {loadMessage}
            </span>
          )}
        </div>
      </div>

      <div className="llm-workspace">
        <div className="card technique-list-card">
          <div className="card-header">
            <span className="card-accent" aria-hidden />
            <div>
              <p className="card-heading">기법 선택</p>
            </div>
            <span className="card-badge">{llmTechniques.length}개 기법</span>
          </div>
          <div className="technique-list">
            {llmTechniques.map((technique) => (
              <button
                key={technique.id}
                type="button"
                className={`technique-option ${
                  selectedTechniqueId === technique.id ? "selected" : ""
                }`}
                onClick={() => setSelectedTechniqueId(technique.id)}
              >
                <span className="technique-option-head">
                  <strong>{technique.name}</strong>
                  <small className="technique-category">
                    {technique.category}
                  </small>
                </span>
                <small className="technique-desc">{technique.description}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="card structure-tree-card">
          <div className="card-header">
            <span className="card-accent" aria-hidden />
            <div>
              <p className="card-heading">ONNX 모듈 트리</p>
            </div>
            <span className={`status-pill mini ${hasNetwork ? "ok" : ""}`}>
              <span className="status-dot" />
              {hasNetwork ? "라이브" : "미로드"}
            </span>
          </div>
          <div className="structure-tree-body">
            {hasNetwork && network ? (
              <OnnxNetworkTree data={network} />
            ) : (
              <p className="structure-tree-placeholder">
                모델을 로드하면 트리가 여기에 표시됩니다.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

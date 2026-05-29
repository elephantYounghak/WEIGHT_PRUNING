export type TechniqueCategory = "quality" | "speed" | "efficiency";

export type Technique = {
  id: string;
  name: string;
  category: TechniqueCategory;
  enabled: boolean;
  description: string;
};

export type Experiment = {
  id: string;
  title: string;
  model: string;
  status: "done" | "running" | "queued";
  createdAt: string;
};

export type ModelDomain = "llm" | "detection";

export type TestModelOption = {
  id: string;
  label: string;
  modelId: string;
  domain: ModelDomain;
};

export const llmModelOptions: TestModelOption[] = [
  {
    id: "qwen-0.5b",
    label: "Qwen2.5 0.5B Instruct",
    modelId: "Qwen/Qwen2.5-0.5B-Instruct",
    domain: "llm",
  },
  {
    id: "qwen-1.5b",
    label: "Qwen2.5 1.5B Instruct",
    modelId: "Qwen/Qwen2.5-1.5B-Instruct",
    domain: "llm",
  },
  {
    id: "qwen-7b",
    label: "Qwen2.5 7B Instruct",
    modelId: "Qwen/Qwen2.5-7B-Instruct",
    domain: "llm",
  },
  {
    // NOTE: `meta-llama/Meta-Llama-3.1-8B-Instruct` is a gated repo on HF
    // (requires login/acceptance), so we swap it to a non-gated checkpoint.
    id: "phi3-mini",
    label: "Phi-3 Mini 4K Instruct",
    modelId: "microsoft/Phi-3-mini-4k-instruct",
    domain: "llm",
  },
];

export const detectionModelOptions: TestModelOption[] = [
  {
    id: "yolo-nano",
    label: "YOLO Nano Detection",
    modelId: "ultralytics/yolo11n",
    domain: "detection",
  },
  {
    id: "rtdetr-base",
    label: "RT-DETR Base",
    modelId: "PekingU/rtdetr_r50vd",
    domain: "detection",
  },
];

export const llmTechniques: Technique[] = [
  {
    id: "laser",
    name: "LASER",
    category: "quality",
    enabled: true,
    description: "레이어 노이즈 정리, 환각 감소, 추론 일관성 강화",
  },
  {
    id: "ties",
    name: "Model Merging (TIES/DARE)",
    category: "quality",
    enabled: false,
    description: "모델 강점 결합, 충돌 최소화, 도메인 적합도 향상",
  },
  {
    id: "specdec",
    name: "Speculative Decoding",
    category: "speed",
    enabled: true,
    description: "Draft-Target 협업, 품질 유지, 응답 속도 가속",
  },
  {
    id: "awq",
    name: "AWQ / SpinQuant",
    category: "efficiency",
    enabled: true,
    description: "저비트 양자화, VRAM 절감, 추론 비용 최적화",
  },
];

export const detectionTechniques: Technique[] = [
  {
    id: "nms",
    name: "NMS Tuning",
    category: "quality",
    enabled: true,
    description: "중복 박스 제거 기준 조정, confidence/IoU threshold 테스트",
  },
  {
    id: "calibration",
    name: "Score Calibration",
    category: "quality",
    enabled: false,
    description: "탐지 confidence 보정, 클래스별 임계값 비교",
  },
  {
    id: "quantization",
    name: "Detection Quantization",
    category: "efficiency",
    enabled: true,
    description: "탐지 모델 경량화, 추론 속도와 정확도 균형 확인",
  },
];

export const metricCards = [
  { label: "Quality Score", value: "78.4", delta: "+4.1%" },
  { label: "Latency (p95)", value: "182ms", delta: "-21.7%" },
  { label: "Peak VRAM", value: "7.2GB", delta: "-33.9%" },
];

export const experiments: Experiment[] = [
  {
    id: "EXP-001",
    title: "AWQ + SpecDec baseline",
    model: "Qwen2.5-7B-Instruct",
    status: "done",
    createdAt: "2026-04-29 22:10",
  },
  {
    id: "EXP-002",
    title: "LASER quality check",
    model: "Phi-3-mini-4k-instruct",
    status: "running",
    createdAt: "2026-04-29 22:33",
  },
  {
    id: "EXP-003",
    title: "Wanda pruning dry-run",
    model: "Mistral-7B-Instruct",
    status: "queued",
    createdAt: "2026-04-29 22:44",
  },
];

const DEFAULT_API_BASE = "http://127.0.0.1:8000";

export function getApiBase(): string {
  return process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") ?? DEFAULT_API_BASE;
}

/** 백엔드 `summary` (`LlmModelSummary`와 동일 필드) */
export type LlmModelSummary = {
  model_id: string;
  total_params: number;
  trainable_params: number;
};

export type LlmStructureModule = {
  name: string;
  type: string;
  params: number;
};

export type LlmModelStructure = {
  layers: LlmStructureModule[];
};

/** 백엔드 `load_network` → 중첩 트리 (마지막 op 이름 제외) */
export type OnnxNetworkTree = {
  [name: string]: OnnxNetworkTree;
};

/** (선택) path 별 weight 메타 — 백엔드가 내려줄 때만 사용 */
export type OnnxWeightMeta = {
  name: string;
  op_type: string;
  shape: number[];
  dtype: string;
};

/** 프론트에서 사용하는 network 뷰 */
export type OnnxNetwork = {
  tree: OnnxNetworkTree;
  weights: Record<string, OnnxWeightMeta[]>;
};

/** UI·다른 코드가 기대하는 정규화된 로드 상태 */
export type LlmModelState = {
  model_id: string;
  model_class: string;
  tokenizer_class: string;
  use_4bit: boolean;
  model_loaded: boolean;
  tokenizer_loaded: boolean;
  summary: LlmModelSummary | null;
  structure?: LlmModelStructure | null;
  network?: OnnxNetwork | null;
  loaded_at: string | null;
};

export type LoadModelResult = {
  ok: boolean;
  model_id: string;
  llm_model_state: LlmModelState;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function parseOnnxNetworkTree(raw: unknown): OnnxNetworkTree {
  if (!isRecord(raw)) return {};
  const tree: OnnxNetworkTree = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!key) continue;
    tree[key] = parseOnnxNetworkTree(value);
  }
  return tree;
}

function parseWeightMeta(raw: unknown): OnnxWeightMeta | null {
  if (!isRecord(raw)) return null;
  const name = typeof raw.name === "string" ? raw.name : "";
  const op_type = typeof raw.op_type === "string" ? raw.op_type : "";
  if (!name || !op_type) return null;
  const shape = Array.isArray(raw.shape)
    ? raw.shape.filter((v): v is number => typeof v === "number")
    : [];
  const dtype = typeof raw.dtype === "string" ? raw.dtype : "";
  return { name, op_type, shape, dtype };
}

function parseOnnxNetwork(raw: unknown): OnnxNetwork | null {
  if (!isRecord(raw)) return null;

  // `{ tree, weights }` (선택 확장 형식)
  if ("tree" in raw) {
    const tree = parseOnnxNetworkTree(raw.tree);
    const weights: Record<string, OnnxWeightMeta[]> = {};
    if (isRecord(raw.weights)) {
      for (const [path, list] of Object.entries(raw.weights)) {
        if (!Array.isArray(list)) continue;
        const metas = list
          .map(parseWeightMeta)
          .filter((m): m is OnnxWeightMeta => m !== null);
        if (metas.length > 0) weights[path] = metas;
      }
    }
    return { tree, weights };
  }

  // 백엔드 `load_network()` 기본: 중첩 dict 그대로
  return { tree: parseOnnxNetworkTree(raw), weights: {} };
}

/**
 * 백엔드는 `model_loaded`/`tokenizer_loaded` 대신
 * `onnx_model_graph`/`tokenizer`(불리언) 등으로 내려줄 수 있고,
 * `model_class`/`tokenizer_class`가 비어 있을 수 있어 UI용으로 맞춥니다.
 */
function normalizeLlmModelState(
  raw: Record<string, unknown>,
  fallbackModelId: string,
): LlmModelState {
  const modelId =
    typeof raw.model_id === "string" && raw.model_id.trim()
      ? raw.model_id
      : fallbackModelId;

  const rawClass =
    typeof raw.model_class === "string" ? raw.model_class.trim() : "";
  const rawTokClass =
    typeof raw.tokenizer_class === "string"
      ? raw.tokenizer_class.trim()
      : "";

  const modelLoaded =
    raw.model_loaded === true ||
    raw.onnx_model_graph === true ||
    false;

  const tokenizerLoaded =
    raw.tokenizer_loaded === true ||
    (typeof raw.tokenizer === "boolean" ? raw.tokenizer : false);

  const loadedAt =
    typeof raw.loaded_at === "string"
      ? raw.loaded_at
      : raw.loaded_at === null
        ? null
        : null;

  let summary: LlmModelSummary | null = null;
  if (isRecord(raw.summary)) {
    const s = raw.summary;
    const sid =
      typeof s.model_id === "string" && s.model_id.trim()
        ? s.model_id
        : modelId;
    summary = {
      model_id: sid,
      total_params: typeof s.total_params === "number" ? s.total_params : 0,
      trainable_params:
        typeof s.trainable_params === "number" ? s.trainable_params : 0,
    };
  }

  const modelClass = rawClass || "(미표시)";
  const tokenizerClass = rawTokClass || "(미표시)";

  const network = isRecord(raw.network)
    ? parseOnnxNetwork(raw.network)
    : undefined;

  let structure: LlmModelStructure | null | undefined;
  if (isRecord(raw.structure) && Array.isArray(raw.structure.layers)) {
    const layers = raw.structure.layers
      .filter(isRecord)
      .map((row) => ({
        name: typeof row.name === "string" ? row.name : "",
        type: typeof row.type === "string" ? row.type : "",
        params: typeof row.params === "number" ? row.params : 0,
      }));
    structure = { layers };
  }

  return {
    model_id: modelId,
    model_class: modelClass,
    tokenizer_class: tokenizerClass,
    use_4bit: Boolean(raw.use_4bit),
    model_loaded: modelLoaded,
    tokenizer_loaded: tokenizerLoaded,
    summary,
    structure,
    network,
    loaded_at: loadedAt,
  };
}

/** 백엔드 `GET /llm/load` — 선택한 Hugging Face LLM을 서버에서 로드합니다. */
export async function loadLlmModel(
  modelNameOrPath: string,
  options?: { use4bit?: boolean },
): Promise<LoadModelResult> {
  const params = new URLSearchParams();
  params.set("model_id", modelNameOrPath);
  if (options?.use4bit) {
    params.set("use_4bit", "true");
  }

  const res = await fetch(
    `${getApiBase()}/llm/load?${params.toString()}`,
    { method: "GET" },
  );

  const data = (await res.json().catch(() => ({}))) as {
    detail?: string | unknown[];
    ok?: boolean;
    model_id?: string;
    llm_model_state?: Record<string, unknown>;
  };

  if (!res.ok) {
    const detail = data.detail;
    let msg: string;
    if (typeof detail === "string") {
      msg = detail;
    } else if (Array.isArray(detail)) {
      msg = detail
        .map((item: unknown) =>
          typeof item === "object" && item !== null && "msg" in item
            ? String((item as { msg: string }).msg)
            : JSON.stringify(item),
        )
        .join("; ");
    } else {
      msg = detail != null ? JSON.stringify(detail) : `HTTP ${res.status}`;
    }
    throw new Error(msg || `HTTP ${res.status}`);
  }

  if (
    data.ok !== true ||
    typeof data.model_id !== "string" ||
    !isRecord(data.llm_model_state)
  ) {
    throw new Error("응답 형식이 올바르지 않습니다.");
  }

  const llm_model_state = normalizeLlmModelState(
    data.llm_model_state,
    data.model_id,
  );

  return {
    ok: data.ok,
    model_id: data.model_id,
    llm_model_state,
  };
}

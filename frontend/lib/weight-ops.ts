/** 기법(LASER, AWQ, Pruning 등)에서 weight 로 다룰 ONNX op_type 화이트리스트.

op_type 만으로 weight 여부가 완전히 결정되지는 않는다.
실제 weight 추출 시에는 initializer input 이 있는 항목만 weight 로 간주한다.
이 모듈은 "기법 대상으로 볼 op 들의 카테고리"만 정의한다.
*/

export const WEIGHT_OPS_LINEAR = new Set(["MatMul", "Gemm"]);
/** Linear 연산. LASER, AWQ, SpinQuant, GPTQ, TIES/DARE merge 등이 주로 노린다. */

export const WEIGHT_OPS_CONV = new Set(["Conv", "ConvTranspose"]);
/** 합성곱. Detection 모델 양자화/프루닝 등에서 사용. */

export const WEIGHT_OPS_NORM = new Set([
  "LayerNormalization",
  "RMSNormalization",
  "BatchNormalization",
  "GroupNormalization",
  "InstanceNormalization",
]);
/** Normalization. scale / bias 가 initializer 로 존재한다. */

export const WEIGHT_OPS_EMBEDDING = new Set(["Gather"]);
/** Embedding lookup. Gather 의 data input 이 initializer 면 embedding table. */

export const WEIGHT_OPS_ALL = new Set<string>([
  ...WEIGHT_OPS_LINEAR,
  ...WEIGHT_OPS_CONV,
  ...WEIGHT_OPS_NORM,
  ...WEIGHT_OPS_EMBEDDING,
]);
/** 전체 합집합. 기본 필터로 사용. */

export const WEIGHT_OPS_BY_CATEGORY = {
  linear: WEIGHT_OPS_LINEAR,
  conv: WEIGHT_OPS_CONV,
  norm: WEIGHT_OPS_NORM,
  embedding: WEIGHT_OPS_EMBEDDING,
} as const;

export type WeightCategory = keyof typeof WEIGHT_OPS_BY_CATEGORY;

export function opCategory(opType: string): WeightCategory | null {
  for (const [category, ops] of Object.entries(WEIGHT_OPS_BY_CATEGORY)) {
    if (ops.has(opType)) return category as WeightCategory;
  }
  return null;
}

export function isWeightOp(opType: string): boolean {
  return WEIGHT_OPS_ALL.has(opType);
}

/** 백엔드가 tree 만 내려줄 때 leaf 모듈 이름으로 weight 여부를 추정한다. */
export const WEIGHT_MODULE_NAMES = new Set([
  "q_proj",
  "k_proj",
  "v_proj",
  "o_proj",
  "gate_proj",
  "up_proj",
  "down_proj",
  "embed_tokens",
  "lm_head",
  "embeddings",
  "word_embeddings",
  "token_embeddings",
]);

export function isWeightModuleName(name: string): boolean {
  if (WEIGHT_MODULE_NAMES.has(name)) return true;
  if (name.endsWith("_proj")) return true;
  if (name.endsWith("_embed")) return true;
  return false;
}

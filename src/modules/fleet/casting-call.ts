export interface CastingRequest { task: string; granularity?: string; depth?: string; }
export interface CastingResult { provider: string; model: string; confidence: number; rationale: string; }

const MAP: Record<string, CastringResult> = {
  code_review: {provider:'zai', model:'glm-5.1', confidence:0.89, rationale:'Reasoning model for code review'},
  deep_reasoning: {provider:'zai', model:'glm-5.1', confidence:0.91, rationale:'Best reasoning model'},
  architecture: {provider:'zai', model:'glm-5.1', confidence:0.85, rationale:'Structured design'},
  creative: {provider:'deepinfra', model:'Bytedance/Seed-2.0-mini', confidence:0.82, rationale:'Creative breadth'},
  research: {provider:'deepinfra', model:'Bytedance/Seed-2.0-mini', confidence:0.78, rationale:'Divergent thinking'},
  quick_fix: {provider:'zai', model:'glm-4.7', confidence:0.75, rationale:'Fast iteration'},
  fast_implementation: {provider:'zai', model:'glm-4.7', confidence:0.73, rationale:'Fast implementation'},
  arithmetic: {provider:'deepinfra', model:'Bytedance/Seed-2.0-mini', confidence:0.89, rationale:'Arithmetic precision'},
  verification: {provider:'deepinfra', model:'Bytedance/Seed-2.0-mini', confidence:0.86, rationale:'Pattern verification'},
  visual_memory: {provider:'zai', model:'glm-5.1', confidence:0.80, rationale:'Visual reasoning'},
};

export async function selectModel(request: CastingRequest): Promise<CastingResult> {
  return MAP[request.task] || MAP.code_review;
}

/**
 * PLAYBOOK.md Schema — TypeScript Type Definitions
 *
 * Source of truth for the PLAYBOOK.md parsed data model.
 * JSON Schema is generated from these types.
 *
 * @see https://github.com/PLAYBOOK-MD/playbook-spec
 */

// ---------------------------------------------------------------------------
// Input Types
// ---------------------------------------------------------------------------

/** Variable types supported in the INPUTS section */
export type VariableType = "string" | "text" | "number" | "boolean" | "enum";

/** An input variable declaration from the ## INPUTS section */
export interface InputDef {
  /** Variable name. Pattern: [a-zA-Z][a-zA-Z0-9_]* */
  name: string;
  /** Variable type */
  type: VariableType;
  /** Default value. If non-empty, the input is not required. */
  default?: string;
  /** Options for enum type (comma-separated in source) */
  options?: string[];
  /** Human-readable description */
  description?: string;
  /** Whether a value must be provided at execution time */
  required: boolean;
}

// ---------------------------------------------------------------------------
// Directives
// ---------------------------------------------------------------------------

/** Reference to an external prompt via @prompt(library:ID) */
export interface PromptReference {
  /** Prompt identifier. Pattern: [a-zA-Z0-9\-]+ */
  prompt_id: string;
}

/** Inline user input request via @elicit(type, "prompt", ...options) */
export interface ElicitationDef {
  /** Elicitation type */
  type: "input" | "confirm" | "select";
  /** Question or prompt text */
  prompt: string;
  /** Options for select type */
  options?: string[];
}

/** Direct MCP tool invocation via @tool(connection, tool_name, {args}) */
export interface StepToolCall {
  /** MCP connection name (not ID) */
  connection_name: string;
  /** Tool to invoke on the MCP server */
  tool_name: string;
  /** JSON string arguments. May contain {{variable}} placeholders. */
  arguments?: string;
}

// ---------------------------------------------------------------------------
// Branching
// ---------------------------------------------------------------------------

/** Condition for if/elif branches. Operators: == and != only. */
export interface Condition {
  /** Variable name to evaluate */
  variable: string;
  /** Comparison operator */
  operator: "==" | "!=";
  /** Value to compare against (string comparison) */
  value: string;
  /** Where the variable comes from */
  source: "input" | "step_output";
}

/** One arm of an if/elif/else block */
export interface Branch {
  /** Condition for this branch. Null for the else branch. */
  condition: Condition | null;
  /** Sub-steps within this branch */
  steps: Step[];
}

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------

/** A single step in a playbook */
export interface Step {
  /** Step number (sequential from 1) */
  number: number;
  /** Display label: "1", "2", "2a", "3b", etc. */
  label: string;
  /** Step title from the heading */
  title: string;
  /** Prompt content with {{variable}} placeholders */
  content: string;
  /** Optional library prompt reference via @prompt() */
  prompt_ref?: PromptReference;
  /** Named variable to store this step's output via @output() */
  output_var?: string;
  /** JSON field to extract from structured output via @output(name, extract:"field") */
  extract_field?: string;
  /** Inline user input request via @elicit() */
  elicitation?: ElicitationDef;
  /** Direct tool invocation via @tool() — skips AI call */
  tool_call?: StepToolCall;
  /** Whether this step contains conditional branches */
  is_branching: boolean;
  /** Conditional branches (if/elif/else blocks) */
  branches?: Branch[];
}

// ---------------------------------------------------------------------------
// Artifacts
// ---------------------------------------------------------------------------

/** Valid artifact types for the ## ARTIFACTS section */
export type ArtifactType =
  | "markdown"
  | "json"
  | "mermaid"
  | "chartjs"
  | "html_css"
  | "javascript"
  | "typescript";

// ---------------------------------------------------------------------------
// Top-Level Definition
// ---------------------------------------------------------------------------

/** Parsed representation of a PLAYBOOK.md document */
export interface PlaybookDefinition {
  /** Playbook title from the # heading (required) */
  title: string;
  /** Description text between title and first ## section */
  description?: string;
  /** System prompt applied to every step */
  system_prompt?: string;
  /** Input variable declarations */
  inputs: InputDef[];
  /** Workflow steps (at least one required) */
  steps: Step[];
  /** Expected output format */
  artifact_type?: ArtifactType;
}

// ---------------------------------------------------------------------------
// Execution State (for implementations)
// ---------------------------------------------------------------------------

/** Execution status constants */
export type ExecutionStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "cancelled"
  | "paused"
  | "awaiting_input"
  | "skipped"
  | "tool_call"
  | "expired";

/** Runtime state of a playbook execution */
export interface ExecutionState {
  /** Unique execution identifier */
  execution_id: string;
  /** Playbook being executed */
  playbook_id: string;
  /** AI model identifier */
  model_id: string;
  /** System prompt (from playbook or override) */
  system_prompt?: string;
  /** Input values provided by the caller */
  input_values: Record<string, string>;
  /** Step outputs by step number */
  step_outputs: Record<number, string>;
  /** Named outputs captured by @output directives */
  named_outputs: Record<string, string>;
  /** Breakpoint step numbers */
  breakpoints: Record<number, boolean>;
  /** Current execution status */
  status: ExecutionStatus;
}

/** Result of executing a single step */
export interface StepResult {
  step_number: number;
  step_title: string;
  input_text: string;
  output_text: string;
  tokens_prompt: number;
  tokens_completion: number;
  latency_ms: number;
  status: ExecutionStatus;
  actual_model?: string;
  finish_reason?: string;
  cost_estimate?: number;
}

// ---------------------------------------------------------------------------
// Parse Result
// ---------------------------------------------------------------------------

/** Non-fatal issue found during parsing */
export interface ParseWarning {
  /** Line number where the warning occurred (1-based) */
  line?: number;
  /** Warning message */
  message: string;
}

/** Result of parsing a PLAYBOOK.md document */
export interface ParseResult {
  /** Parsed playbook definition (null if fatal error) */
  definition: PlaybookDefinition | null;
  /** Non-fatal warnings */
  warnings: ParseWarning[];
}

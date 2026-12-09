"use client";

import { abortAgentRun, getAgentRun, getPostSet, resumeOrchestration, retryAgentRun, setAgentModel } from "@sparlby/sdk";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Topbar } from "@/components/shell/topbar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { Panel, PanelBody, PanelFoot, PanelHead } from "@/components/ui/panel";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SkeletonRows } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/ui/status-pill";
import { Tag } from "@/components/ui/tag";
import { Time } from "@/components/ui/time";
import {
  AGENT_ERROR_TEXT,
  GUARDRAILS_LATER,
  GUARDRAIL_THRESHOLDS,
  byCost,
  formatDuration,
  formatTokens,
  formatUsd,
  runDuration,
  runState,
  stepTone,
  stepTypeLabel,
} from "@/lib/agents";
import { browserApi, settle } from "@/lib/api/browser";
import { displayMessage, type ApiError } from "@/lib/api/errors";
import type { Agent, AgentRun, CostReport, CostRow } from "@/lib/api/models";
import { composerHref } from "@/lib/composer";
import { SCREENS } from "@/lib/nav";
import { cn } from "@/lib/utils";

/*
 * Agents (agents.html): one run's steps with the account each served, the
 * model routing per agent (Admins choose each agent's model since Sprint 8),
 * spend by agent / model / workflow / account, and the guardrail thresholds.
 * Retry and abort are later.
 */

export interface AgentsScreenProps {
  workspace: { id: string; slug: string; name: string; timezone: string; archived: boolean };
  /** null when a list couldn't be loaded. */
  agents: Agent[] | null;
  runs: AgentRun[] | null;
  /** The run shown first, with its steps (?run=<id>, else the latest). */
  initialRun: AgentRun | null;
  costs: CostReport | null;
  /**
   * The member is scoped to some groups or accounts: runs and costs span
   * every account, so the API refuses them (403) and agent spend reads 0.
   */
  scoped?: boolean;
  /** Admins choose each agent's model for this workspace. */
  canManage?: boolean;
}

function errorText(error: ApiError): string {
  return AGENT_ERROR_TEXT[error.code] ?? displayMessage(error);
}

/** "Run 0193A4F2": a short handle for a run id. */
export function shortRunId(id: string): string {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

function RunStatus({ state }: { state: string }) {
  const s = runState(state);
  return <StatusPill tone={s.tone} shape={s.shape} label={s.label} />;
}

function PanelTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="font-label text-caption font-semibold tracking-[0.09em] uppercase">
      {children}
    </h2>
  );
}

const SCOPED_TEXT =
  "Runs and costs span every account in the workspace, so they're shown to members with access to all of it. Your access is limited to some groups or accounts.";

export function AgentsScreen({ workspace, agents, runs, initialRun, costs, scoped = false, canManage = false }: AgentsScreenProps) {
  const [selectedId, setSelectedId] = useState<string | undefined>(initialRun?.id ?? runs?.[0]?.id);
  const [detail, setDetail] = useState<AgentRun | null>(initialRun);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);
  const id = useId();

  async function select(runId: string) {
    setSelectedId(runId);
    setError(null);
    const req = ++request.current;
    setLoading(true);
    const r = await settle(getAgentRun({ client: browserApi, path: { workspace_id: workspace.id, run_id: runId } }));
    if (req !== request.current) return;
    setLoading(false);
    if (!r.ok) {
      setError(errorText(r.error));
      return;
    }
    setDetail(r.data);
    window.history.replaceState(null, "", `${window.location.pathname}?run=${encodeURIComponent(runId)}`);
  }

  const sub = [
    agents ? `${agents.length} ${agents.length === 1 ? "agent" : "agents"}` : null,
    costs && !scoped ? `${formatUsd(costs.total_usd)} in 30 days` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <Topbar title={SCREENS.agents.title} sub={sub || undefined} />
      <main id="main" tabIndex={-1} className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] content-start p-6 outline-none max-rail:p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_320px] items-start gap-3.5 max-wide:grid-cols-[minmax(0,1fr)]">
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3.5">
            {error ? (
              <Notice tone="danger" role="alert">
                Couldn&apos;t load that run. {error}
              </Notice>
            ) : null}
            {scoped ? (
              <Panel>
                <EmptyState icon="agents" title="Runs aren't shown at your scope" description={SCOPED_TEXT} />
              </Panel>
            ) : detail ? (
              <RunDetail key={detail.id} workspace={workspace} run={detail} loading={loading} canControl={canManage && !workspace.archived} />
            ) : (
              <Panel>
                <EmptyState
                  icon="agents"
                  title={runs === null ? "Couldn't load runs" : "No runs yet"}
                  description={
                    runs === null
                      ? "Reload to try again."
                      : "Runs appear here as agents work: drafting a post set, testing a voice, enriching items."
                  }
                />
              </Panel>
            )}
            <AgentTable agents={agents} showCost={!scoped} workspaceId={workspace.id} canManage={canManage && !workspace.archived} />
          </div>

          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3.5">
            <CostPanel costs={costs} tz={workspace.timezone} scoped={scoped} />
            <Panel aria-labelledby={`${id}-runs`}>
              <PanelHead>
                <PanelTitle id={`${id}-runs`}>Recent runs</PanelTitle>
              </PanelHead>
              {scoped ? (
                <PanelBody>
                  <p className="text-sm text-fg-muted">Not shown at your scope.</p>
                </PanelBody>
              ) : runs === null ? (
                <PanelBody>
                  <p className="text-sm text-fg-muted">Couldn&apos;t load recent runs. Reload to try again.</p>
                </PanelBody>
              ) : runs.length === 0 ? (
                <PanelBody>
                  <p className="text-sm text-fg-muted">No runs yet.</p>
                </PanelBody>
              ) : (
                <ul aria-labelledby={`${id}-runs`} className="max-h-96 overflow-y-auto">
                  {runs.map((r) => {
                    const ms = runDuration(r);
                    return (
                      <li key={r.id}>
                        <button
                          type="button"
                          aria-current={r.id === selectedId ? "true" : undefined}
                          onClick={() => void select(r.id)}
                          className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2.5 gap-y-1 border-b border-border px-3.5 py-2.5 text-left hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 aria-[current=true]:bg-accent-soft"
                        >
                          <span title={r.workflow_key} className="text-sm font-medium wrap-anywhere">
                            {workflowName(r.workflow_key)}
                          </span>
                          <RunStatus state={r.state} />
                          <span className="col-span-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-caption text-fg-muted tabular-nums">
                            <Time value={r.started_at} tz={workspace.timezone} format="datetime" className="text-caption whitespace-normal" />
                            <span>{formatTokens(r.step_count)} {r.step_count === 1 ? "step" : "steps"}</span>
                            {ms !== null ? <span>{formatDuration(ms)}</span> : null}
                            <span className="font-mono wrap-anywhere">{formatUsd(r.cost_usd)}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
            <GuardrailsPanel />
          </div>
        </div>
      </main>
    </>
  );
}

/** Variant id → account nickname, from the run's post set (when it drafted one). */
function useVariantNames(workspaceId: string, run: AgentRun): Map<string, string> {
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const setId = run.subject_type === "post_set" ? run.subject_id : null;
  const needs = !!setId && run.steps.some((s) => s.post_variant_id);
  useEffect(() => {
    if (!needs || !setId) return;
    let live = true;
    settle(getPostSet({ client: browserApi, path: { workspace_id: workspaceId, set_id: setId } })).then((r) => {
      if (!live || !r.ok) return;
      setNames(new Map(r.data.variants.map((v) => [v.id, v.nickname])));
    });
    return () => {
      live = false;
    };
  }, [needs, setId, workspaceId]);
  return names;
}

function workflowName(workflow: string): string {
  const words = workflow.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function RunSteps({ run, names }: { run: AgentRun; names: Map<string, string> }) {
  return (
    <ol aria-label={`Steps of run ${shortRunId(run.id)}`} className="grid min-w-0 grid-cols-[minmax(0,1fr)]">
      {[...run.steps].sort((a, b) => a.seq - b.seq).map((step) => {
        const variant = step.post_variant_id;
        const account = variant ? names.get(variant) : undefined;
        const tone = stepTone(step);
        return (
          <li
            key={step.id}
            data-tone={tone}
            className={cn(
              "grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,35%)] items-baseline gap-x-4 gap-y-1.5 border-t border-border px-4 py-3",
              tone === "warn" && "bg-warn-bg",
              tone === "ok" && "bg-ok-bg",
              tone === "danger" && "bg-danger-bg",
            )}
          >
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-sm font-semibold wrap-anywhere">
                {run.workflow_key === "manual_edit" && step.step_type === "embedding" ? "Similarity index" : step.agent_key}
              </span>
              <span className="text-caption text-fg-muted">{stepTypeLabel(step.step_type)}</span>
              {step.state !== "succeeded" ? <RunStatus state={step.state} /> : null}
            </div>
            <span className="text-right font-mono text-caption tabular-nums wrap-anywhere">
              <span className="sr-only">Step cost </span>
              {formatUsd(step.cost_usd)}
            </span>
            <div className="col-span-2 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1 text-caption text-fg-muted">
              {variant ? <span className="wrap-anywhere" title={variant}>{account ? `Account · ${account}` : `Post variant · ${variant.slice(0, 8)}`}</span> : null}
              {step.model ? <span className="font-mono wrap-anywhere">{step.model}</span> : null}
              {step.fallback_from ? <span className="wrap-anywhere">Fallback from {step.fallback_from}</span> : null}
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
                {step.tokens_in || step.tokens_out ? (
                  <>
                    <span>{formatTokens(step.tokens_in)} input tokens</span>
                    <span>{formatTokens(step.tokens_out)} output tokens</span>
                  </>
                ) : null}
                <span>{formatDuration(step.latency_ms)}</span>
              </div>
              {step.error ? <span className="text-danger wrap-anywhere">{step.error}</span> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* P2-M1.7: stop a queued or running run (the account in progress finishes first),
   or queue a failed or stopped drafting run again. */
function RunControls({ workspace, run }: { workspace: AgentsScreenProps["workspace"]; run: AgentRun }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const active = run.state === "queued" || run.state === "running";
  const stopped = run.state === "failed" || run.state === "aborted";
  const orchestration = run.workflow_key === "orchestration";
  const retryable = stopped && (run.workflow_key === "draft_from_content" || orchestration);
  if (!active && !retryable) return null;

  async function act() {
    setBusy(true);
    setMessage(null);
    const path = { workspace_id: workspace.id, run_id: run.id };
    const r = active
      ? await settle(abortAgentRun({ client: browserApi, path }))
      : orchestration
        ? await settle(resumeOrchestration({ client: browserApi, path }))
        : await settle(retryAgentRun({ client: browserApi, path }));
    setBusy(false);
    if (!r.ok) {
      setMessage(r.error.message);
      return;
    }
    setMessage(active ? "Stopping after the current account." : orchestration ? "Resuming from the first unfinished stage." : "Queued again.");
    router.refresh();
  }

  return (
    <span className="flex min-w-0 flex-wrap items-center gap-2">
      <Button size="sm" variant={active ? "ghost" : "primary"} disabled={busy} onClick={() => void act()}>
        {busy ? (active ? "Stopping…" : "Queuing…") : active ? "Stop run" : orchestration ? "Resume" : "Retry"}
      </Button>
      {message ? (
        <span role="status" className="text-caption text-fg-muted">
          {message}
        </span>
      ) : null}
    </span>
  );
}

function RunDetail({
  workspace,
  run,
  loading,
  canControl = false,
}: {
  workspace: AgentsScreenProps["workspace"];
  run: AgentRun;
  loading: boolean;
  canControl?: boolean;
}) {
  const names = useVariantNames(workspace.id, run);
  const id = useId();
  const ms = runDuration(run);
  const manualEdit = run.workflow_key === "manual_edit";
  const sandbox = run.steps.some((step) => step.model?.startsWith("sandbox/"));
  const metrics = [
    { label: "Duration", value: ms === null ? "—" : formatDuration(ms) },
    { label: "Input tokens", value: formatTokens(run.tokens_in) },
    { label: "Output tokens", value: formatTokens(run.tokens_out) },
    { label: "Cost", value: formatUsd(run.cost_usd) },
  ];
  return (
    <Panel aria-labelledby={`${id}-run`} aria-busy={loading} className={cn("@container overflow-hidden", loading && "opacity-60")}>
      <PanelBody className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 px-4 py-4">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <p id={`${id}-run`} className="font-mono text-caption text-fg-muted">Run {shortRunId(run.id)}</p>
            <h2 title={run.workflow_key} className="mt-0.5 text-lg font-semibold wrap-anywhere">{workflowName(run.workflow_key)}</h2>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <RunStatus state={run.state} />
            {canControl ? <RunControls workspace={workspace} run={run} /> : null}
          </div>
        </div>
        {manualEdit ? (
          <p className="max-w-prose text-sm text-fg-muted text-pretty">
            {run.state === "failed"
              ? "The duplicate check for this edit didn’t complete."
              : run.state === "succeeded"
                ? "Sparlby refreshed the post’s similarity index after an edit so it can check for duplicates."
                : "This run refreshes the post’s similarity index for duplicate checks after an edit."}
            {sandbox ? " Sandbox embeddings cost $0." : ""}
          </p>
        ) : null}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-border bg-surface px-3 py-2.5 @min-[32rem]:grid-cols-4">
          {metrics.map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="text-caption text-fg-muted">{label}</dt>
              <dd className="font-mono text-sm font-medium tabular-nums wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-caption text-fg-muted">
          <span>Started <Time value={run.started_at} tz={workspace.timezone} format="datetime" /></span>
          {!manualEdit ? <span className="wrap-anywhere">Trigger · {run.trigger.replaceAll("_", " ")}</span> : null}
          {run.subject_type === "post_set" && run.subject_id ? (
            <Link href={composerHref(workspace.slug, { set: run.subject_id })} className="font-medium text-accent hover:underline">
              Open the post set
            </Link>
          ) : null}
        </div>
      </PanelBody>
      {run.error ? (
        <Notice tone="danger" className="m-3.5 wrap-anywhere">
          {run.error}
        </Notice>
      ) : null}
      {loading ? (
        <SkeletonRows rows={3} label="Loading run" />
      ) : run.steps.length === 0 ? (
        <PanelBody className="border-t border-border">
          <p className="text-sm text-fg-muted">No steps recorded{run.state === "queued" ? " yet — the run is queued" : ""}.</p>
        </PanelBody>
      ) : (
        <RunSteps run={run} names={names} />
      )}
      {run.children && run.children.length > 0 ? <RunGraph runs={run.children} names={names} /> : null}
    </Panel>
  );
}

/* P2-M7.4: an orchestration's children (drafting, media), each with its own steps and
   cost, in the order they ran. */
function RunGraph({ runs, names }: { runs: AgentRun[]; names: Map<string, string> }) {
  const total = runs.reduce((sum, r) => sum + Number(r.cost_usd), 0);
  return (
    <section aria-label="Run graph" className="border-t border-border px-3.5 py-3">
      <h3 className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm font-semibold">
        Run graph <span className="font-mono text-caption font-normal text-fg-muted tabular-nums wrap-anywhere">{formatUsd(String(total))} across {runs.length} runs</span>
      </h3>
      <ol className="grid gap-2">
        {runs.map((r) => (
          <li key={r.id} className="min-w-0 overflow-hidden rounded-md border border-border">
            <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-sm">
              <Tag tone="outline" title={r.workflow_key} className="max-w-full truncate">{workflowName(r.workflow_key)}</Tag>
              <RunStatus state={r.state} />
              <span className="flex-1" />
              <span className="font-mono text-caption tabular-nums wrap-anywhere">{formatUsd(r.cost_usd)}</span>
            </div>
            {r.steps.length > 0 ? <RunSteps run={r} names={names} /> : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

function ModelSelector({
  agent,
  disabled,
  onChoose,
}: {
  agent: Agent;
  disabled: boolean;
  onChoose: (agent: Agent, model: string) => Promise<void>;
}) {
  const [customMode, setCustomMode] = useState(false);
  const [customValue, setCustomValue] = useState("");

  const choices = Array.from(new Set([agent.model, ...agent.choices]));
  const gemini = choices.filter((c) => c.startsWith("gemini/"));
  const openai = choices.filter((c) => c.startsWith("openai/"));
  const anthropic = choices.filter((c) => c.startsWith("anthropic/"));
  const openrouter = choices.filter((c) => c.startsWith("openrouter/"));
  const other = choices.filter(
    (c) =>
      !c.startsWith("gemini/") &&
      !c.startsWith("openai/") &&
      !c.startsWith("anthropic/") &&
      !c.startsWith("openrouter/"),
  );

  if (customMode) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          type="text"
          aria-label={`Custom model for ${agent.name}`}
          placeholder="provider/model"
          value={customValue}
          disabled={disabled}
          onChange={(e) => setCustomValue(e.target.value)}
          className="h-8 w-40 min-w-0 flex-auto rounded-sm border border-border-strong bg-surface px-1.5 font-mono text-xs"
        />
        <Button
          size="sm"
          disabled={disabled || !customValue.trim()}
          onClick={() => {
            void onChoose(agent, customValue.trim());
            setCustomMode(false);
          }}
        >
          Save
        </Button>
        <Button size="sm" variant="ghost" disabled={disabled} onClick={() => setCustomMode(false)}>
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <select
      aria-label={`Model for ${agent.name}`}
      value={agent.model}
      disabled={disabled}
      onChange={(e) => {
        if (e.target.value === "__custom__") {
          setCustomValue("");
          setCustomMode(true);
        } else {
          void onChoose(agent, e.target.value);
        }
      }}
      className="h-9 w-full min-w-0 rounded-sm border border-border-strong bg-surface px-2 font-mono text-xs"
    >
      {gemini.length > 0 ? (
        <optgroup label="Google Gemini">
          {gemini.map((m) => (
            <option key={m} value={m}>
              {m}
              {m === agent.default_model ? " (default)" : ""}
            </option>
          ))}
        </optgroup>
      ) : null}
      {anthropic.length > 0 ? (
        <optgroup label="Anthropic (Claude)">
          {anthropic.map((m) => (
            <option key={m} value={m}>
              {m}
              {m === agent.default_model ? " (default)" : ""}
            </option>
          ))}
        </optgroup>
      ) : null}
      {openai.length > 0 ? (
        <optgroup label="OpenAI">
          {openai.map((m) => (
            <option key={m} value={m}>
              {m}
              {m === agent.default_model ? " (default)" : ""}
            </option>
          ))}
        </optgroup>
      ) : null}
      {openrouter.length > 0 ? (
        <optgroup label="OpenRouter">
          {openrouter.map((m) => (
            <option key={m} value={m}>
              {m}
              {m === agent.default_model ? " (default)" : ""}
            </option>
          ))}
        </optgroup>
      ) : null}
      {other.length > 0 ? (
        <optgroup label="Other Models">
          {other.map((m) => (
            <option key={m} value={m}>
              {m}
              {m === agent.default_model ? " (default)" : ""}
            </option>
          ))}
        </optgroup>
      ) : null}
      <option value="__custom__">Custom model string...</option>
    </select>
  );
}

function AgentTable({
  agents: fromServer,
  showCost,
  workspaceId,
  canManage,
}: {
  agents: Agent[] | null;
  showCost: boolean;
  workspaceId: string;
  canManage: boolean;
}) {
  const id = useId();
  const [agents, setAgents] = useState(fromServer);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const editable = canManage && (agents?.some((a) => a.editable) ?? false);

  async function choose(a: Agent, model: string) {
    setSaving(a.agent_key);
    setError(null);
    const r = await settle(
      setAgentModel({
        client: browserApi,
        path: { workspace_id: workspaceId, agent_key: a.agent_key },
        body: { model: model === a.default_model ? null : model, fallbacks: [] },
      }),
    );
    setSaving(null);
    if (!r.ok) {
      setError(errorText(r.error));
      return;
    }
    setAgents((list) => list?.map((x) => (x.agent_key === a.agent_key ? r.data : x)) ?? list);
  }
  return (
    <Panel aria-labelledby={`${id}-config`} className="@container">
      <PanelHead>
        <PanelTitle id={`${id}-config`}>Agent configuration</PanelTitle>
      </PanelHead>
      {agents === null ? (
        <PanelBody>
          <p className="text-sm text-fg-muted">Couldn&apos;t load the agents. Reload to try again.</p>
        </PanelBody>
      ) : (
        <ul aria-label="Agents, their models and 30-day cost" className="divide-y divide-border">
          {agents.map((a) => (
            <li key={a.agent_key} className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-x-4 gap-y-2.5 px-4 py-3 @min-[26rem]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @min-[44rem]:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)_minmax(0,1.5fr)]">
              <h3 className="text-sm font-semibold wrap-anywhere @min-[26rem]:pt-0.5">{a.name}</h3>
              <div className="min-w-0">
                <p className="mb-0.5 text-caption text-fg-muted">Model</p>
                {editable && a.editable ? (
                  <ModelSelector agent={a} disabled={saving !== null} onChoose={choose} />
                ) : (
                  <p className="font-mono text-xs wrap-anywhere">{a.model}</p>
                )}
              </div>
              <dl className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-1.5 @min-[26rem]:col-span-2 @min-[44rem]:col-span-1">
                <div className="col-span-2 min-w-0">
                  <dt className="text-caption text-fg-muted">Fallback</dt>
                  <dd className="font-mono text-xs wrap-anywhere">{a.fallback_models.length ? a.fallback_models.join(", ") : "None"}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-caption text-fg-muted">Temperature</dt>
                  <dd className="font-mono text-xs tabular-nums">{a.temperature.toFixed(1)}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-caption text-fg-muted">30-day cost</dt>
                  <dd className="font-mono text-xs tabular-nums wrap-anywhere">
                    {showCost ? formatUsd(a.cost_30d_usd) : (
                      <>
                        <span aria-hidden="true">—</span>
                        <span className="sr-only">Not shown at your scope</span>
                      </>
                    )}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
      {error ? (
        <PanelBody>
          <p role="alert" className="text-caption font-medium text-danger">
            {error}
          </p>
        </PanelBody>
      ) : null}
      {editable ? <PanelFoot>Model changes apply to the next call. Models need a known price to enforce cost caps.</PanelFoot> : null}
    </Panel>
  );
}

const COST_GROUPS = [
  { value: "by_agent", label: "Agent" },
  { value: "by_model", label: "Model" },
  { value: "by_workflow", label: "Workflow" },
  { value: "by_account", label: "Account" },
] as const;

function CostRows({ group, rows }: { group: (typeof COST_GROUPS)[number]; rows: CostRow[] }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="min-w-0">
      <h3 id={id} className="sr-only">By {group.label.toLowerCase()}</h3>
      {rows.length === 0 ? (
        <p className="text-caption text-fg-muted">No calls in this period.</p>
      ) : (
        <ul className="divide-y divide-border">
          {byCost(rows).map((r) => (
            <li key={r.key} className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,38%)] items-baseline gap-x-3 py-2 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="text-sm leading-snug wrap-anywhere" title={r.label}>
                  {group.value === "by_workflow" ? workflowName(r.label) : r.label}
                </p>
                <p className="mt-0.5 text-caption text-fg-muted tabular-nums wrap-anywhere">
                  {formatTokens(r.calls)} {r.calls === 1 ? "call" : "calls"}
                </p>
              </div>
              <span className="text-right font-mono text-caption tabular-nums wrap-anywhere">{formatUsd(r.cost_usd)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CostPanel({ costs, tz, scoped }: { costs: CostReport | null; tz: string; scoped: boolean }) {
  const id = useId();
  const [group, setGroup] = useState<(typeof COST_GROUPS)[number]["value"]>("by_agent");
  const selected = COST_GROUPS.find((option) => option.value === group) ?? COST_GROUPS[0];
  return (
    <Panel aria-labelledby={`${id}-cost`}>
      <PanelHead>
        <PanelTitle id={`${id}-cost`}>Cost</PanelTitle>
      </PanelHead>
      {scoped ? (
        <PanelBody>
          <p className="text-sm text-fg-muted">{SCOPED_TEXT}</p>
        </PanelBody>
      ) : costs === null ? (
        <PanelBody>
          <p className="text-sm text-fg-muted">Couldn&apos;t load costs. Reload to try again.</p>
        </PanelBody>
      ) : (
        <PanelBody className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3.5">
          <div className="min-w-0">
            <p className="text-caption text-fg-muted">Last 30 days</p>
            <p className="font-mono text-2xl font-semibold tabular-nums wrap-anywhere">{formatUsd(costs.total_usd)}</p>
            <p className="mt-1 text-caption text-fg-muted">
              <Time value={costs.since} tz={tz} format="date" showZone={false} className="font-sans text-caption" /> to{" "}
              <Time value={costs.until} tz={tz} format="date" showZone={false} className="font-sans text-caption" />
            </p>
          </div>
          <SegmentedControl
            aria-label="Group costs by"
            options={COST_GROUPS}
            value={group}
            onValueChange={setGroup}
            className="grid min-w-0 grid-cols-4 [&>button]:h-10 [&>button]:min-w-0 [&>button]:px-0.5 [&>button]:wrap-anywhere"
          />
          <CostRows group={selected} rows={costs[group]} />
        </PanelBody>
      )}
    </Panel>
  );
}

function GuardrailsPanel() {
  const id = useId();
  return (
    <Panel aria-labelledby={`${id}-guardrails`}>
      <PanelHead>
        <PanelTitle id={`${id}-guardrails`}>Guardrails</PanelTitle>
      </PanelHead>
      <PanelBody className="grid gap-2">
        <dl className="grid gap-2">
          {GUARDRAIL_THRESHOLDS.map((g) => (
            <div key={g.label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,54%)] items-baseline gap-x-2 gap-y-0.5">
              <dt className="text-sm">{g.label}</dt>
              <dd className="text-right font-mono text-xs tabular-nums wrap-anywhere">{g.value}</dd>
              {g.note ? <dd className="col-span-2 text-caption text-fg-subtle">{g.note}</dd> : null}
            </div>
          ))}
        </dl>
        <p className="text-caption text-fg-subtle">{GUARDRAILS_LATER.join(", ")} arrive later.</p>
        <div className="h-px bg-border" />
        <p className="text-caption text-fg-subtle">Guardrails run outside the agents, so an agent cannot influence its own gate.</p>
      </PanelBody>
    </Panel>
  );
}

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  getSettings,
  resolveSprintTargetISO,
  resolveFlywheelCopy,
} from "@/lib/settings";
import type {
  Goal,
  GoalHorizon,
  Intel,
  IntelCategory,
  Message,
  Persona,
} from "@/lib/database.types";

import { TopBar } from "@/components/dashboard/TopBar";
import { Launchpad } from "@/components/dashboard/Launchpad";
import { Mission } from "@/components/dashboard/Mission";
import { Scoreboard } from "@/components/dashboard/Scoreboard";
import { CommandCenter } from "@/components/dashboard/CommandCenter";
import { CompanyBrain } from "@/components/dashboard/CompanyBrain";
import { Decisions } from "@/components/dashboard/Decisions";
import { ContentIntel } from "@/components/dashboard/ContentIntel";
import { Flywheel } from "@/components/dashboard/Flywheel";
import { AskTeam } from "@/components/dashboard/AskTeam";
import { TodayView } from "@/components/dashboard/TodayView";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

// Phase 2: read-only bento dashboard, every data panel reads live from Supabase.
export default async function Home() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [metricsRes, goalsRes, recsRes, decisionsRes, intelRes, messagesRes, settings] =
    await Promise.all([
      supabase.from("metrics").select("*").order("sort_order"),
      supabase.from("goals").select("*").order("sort_order"),
      supabase.from("recommendations").select("*").eq("status", "new").order("created_at"),
      supabase.from("decisions").select("*").eq("status", "open").order("sort_order"),
      supabase.from("intel").select("*").order("created_at"),
      supabase.from("messages").select("*").order("created_at").limit(200),
      getSettings(supabase),
    ]);

  const metrics = metricsRes.data ?? [];
  const recommendations = recsRes.data ?? [];
  const decisions = decisionsRes.data ?? [];

  const goalsByHorizon = groupGoals(goalsRes.data ?? []);
  const intelByCategory = groupIntel(intelRes.data ?? []);
  const askInitial = buildAskInitial(messagesRes.data ?? []);

  // Config from the settings table (env / hardcoded fallback) — PLAN-v2 §3.
  const targetISO = resolveSprintTargetISO(settings);
  const flywheel = resolveFlywheelCopy(settings);

  return (
    <div className="relative min-h-dvh overflow-hidden">
      {/* atmosphere (ported from prototype) */}
      <div
        className="pointer-events-none absolute"
        style={{
          top: -200,
          right: -150,
          width: 600,
          height: 600,
          background: "radial-gradient(circle, rgba(255,176,32,0.08) 0%, transparent 65%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(var(--line-soft) 1px, transparent 1px), linear-gradient(90deg, var(--line-soft) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div className="relative mx-auto max-w-[1340px] px-6 pb-10 pt-7">
        <TopBar targetISO={targetISO} />
        <DashboardShell
          today={
            <TodayView
              targetISO={targetISO}
              metrics={metrics}
              goalsByHorizon={goalsByHorizon}
              recommendations={recommendations}
              decisions={decisions}
            />
          }
          full={
            <div className="bento">
              <Launchpad />
              <Mission targetISO={targetISO} />
              <Scoreboard metrics={metrics} />
              <CommandCenter goalsByHorizon={goalsByHorizon} />
              <CompanyBrain recommendations={recommendations} />
              <Decisions decisions={decisions} />
              <ContentIntel intelByCategory={intelByCategory} />
              <Flywheel
                steps={flywheel.steps}
                visionLead={flywheel.visionLead}
                visionAccent={flywheel.visionAccent}
              />
              <AskTeam initial={askInitial} />
            </div>
          }
        />
      </div>
    </div>
  );
}

function groupGoals(goals: Goal[]): Record<GoalHorizon, Goal[]> {
  const out: Record<GoalHorizon, Goal[]> = { week: [], month: [], quarter: [] };
  for (const g of goals) out[g.horizon]?.push(g);
  return out;
}

function groupIntel(intel: Intel[]): Record<IntelCategory, Intel[]> {
  const out: Record<IntelCategory, Intel[]> = {
    competitors: [],
    x_signals: [],
    top_comments: [],
    trends: [],
  };
  for (const it of intel) out[it.category]?.push(it);
  return out;
}

type PersonaThread = {
  threadId: string | null;
  turns: { role: "user" | "assistant"; content: string }[];
  pending: boolean;
};

// Seed each advisor tab with its most recent thread (messages arrive oldest-first).
function buildAskInitial(messages: Message[]): Record<Persona, PersonaThread> {
  const out: Record<Persona, PersonaThread> = {
    bryce: { threadId: null, turns: [], pending: false },
    michelle: { threadId: null, turns: [], pending: false },
    stacy: { threadId: null, turns: [], pending: false },
  };
  for (const persona of ["bryce", "michelle", "stacy"] as Persona[]) {
    const own = messages.filter((m) => m.persona === persona);
    if (own.length === 0) continue;
    const latestThread = own[own.length - 1].thread_id;
    out[persona] = {
      threadId: latestThread,
      turns: own
        .filter((m) => m.thread_id === latestThread)
        .map((m) => ({ role: m.role, content: m.content })),
      pending: false,
    };
  }
  return out;
}

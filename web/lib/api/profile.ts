import { config } from "./config";
import { getUserSearchProfile } from "./discovery/profile";
import {
  feedbackCounts,
  getProfile,
  listDocuments,
  listFacts,
  listOpportunities,
  listOutreach,
} from "./memory/db";
import { memoryStats } from "./memory/rag";

export type ProfileSession = {
  email?: string;
  orgName?: string;
  orgId?: string;
} | null;

export type ProfileData = {
  account: {
    connected: boolean;
    email?: string;
    orgName?: string;
    orgId?: string;
    name?: string;
    userEmail?: string;
    github?: string;
    linkedin?: string;
    website?: string;
  };
  profile: Record<string, unknown>;
  derived: {
    summary: string;
    roles: string[];
    skills: string[];
    locations: string[];
    industries: string[];
    exclude: string[];
    remote: boolean | null;
    seniority: string | null;
    stage: string | null;
  };
  facts: { id: number; kind: string; key: string; value: string; created_at: string }[];
  documents: {
    id: number;
    filename: string;
    mime: string | null;
    chars: number;
    created_at: string;
    preview: string;
  }[];
  memory: { chunks: number; sources: Record<string, number> };
  activity: {
    opportunities: { total: number; byStatus: Record<string, number> };
    outreach: { total: number; byStatus: Record<string, number> };
    feedback: { up: number; down: number };
  };
};

export function buildProfileData(userId: number, session: ProfileSession): ProfileData {
  const profile = getProfile(userId);
  const derived = getUserSearchProfile(userId);
  const facts = listFacts(userId);
  const documents = listDocuments(userId).map((document) => ({
    id: document.id,
    filename: document.filename,
    mime: document.mime,
    chars: document.chars,
    created_at: document.created_at,
    preview: document.text.slice(0, 500),
  }));
  const memory = memoryStats(userId);
  const opportunities = listOpportunities(userId, { limit: 1000 });
  const outreach = listOutreach(userId);
  const feedback = feedbackCounts(userId);

  const opportunityStatus: Record<string, number> = {};
  for (const opportunity of opportunities) {
    opportunityStatus[opportunity.status] = (opportunityStatus[opportunity.status] ?? 0) + 1;
  }

  const outreachStatus: Record<string, number> = {};
  for (const item of outreach) {
    outreachStatus[item.status] = (outreachStatus[item.status] ?? 0) + 1;
  }

  return {
    account: {
      connected: Boolean(session),
      email: session?.email,
      orgName: session?.orgName,
      orgId: session?.orgId,
      name: config.user.name || undefined,
      userEmail: config.user.email || undefined,
      github: config.user.github || undefined,
      linkedin: config.user.linkedin || undefined,
      website: config.user.website || undefined,
    },
    profile,
    derived: {
      summary: derived.summary,
      roles: derived.roles,
      skills: derived.skills,
      locations: derived.locations,
      industries: derived.industries,
      exclude: derived.exclude,
      remote: derived.remote,
      seniority: derived.seniority,
      stage: derived.stage,
    },
    facts: facts.map((fact) => ({
      id: fact.id,
      kind: fact.kind,
      key: fact.key,
      value: fact.value,
      created_at: fact.created_at,
    })),
    documents,
    memory,
    activity: {
      opportunities: { total: opportunities.length, byStatus: opportunityStatus },
      outreach: { total: outreach.length, byStatus: outreachStatus },
      feedback,
    },
  };
}

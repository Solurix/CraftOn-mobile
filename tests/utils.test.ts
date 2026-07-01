import { monthlyEarnings } from "../src/lib/earnings";
import { jobInsights } from "../src/lib/insights";
import { workerCompleteness, contractorCompleteness } from "../src/lib/completeness";
import { recommendJobs, scoreJob } from "../src/lib/recommend";
import type { Job, Matching, WorkerProfile, ContractorProfile } from "../src/lib/api/models";

// Minimal fixtures: only the fields the pure functions read.
function job(p: Partial<Job>): Job {
  return {
    id: "j",
    contractor_id: "c",
    trades: ["大工"],
    work_date: "2026-07-01",
    start_time: "08:00:00",
    end_time: "17:00:00",
    prefecture: "東京都",
    area: "",
    address: null,
    daily_wage: 18000,
    headcount: 1,
    notes: null,
    status: "open",
    created_at: "2026-06-01T00:00:00Z",
    updated_at: "2026-06-01T00:00:00Z",
    ...p,
  } as Job;
}

function matching(p: Partial<Matching>): Matching {
  return {
    id: "m",
    job_id: "j",
    worker_id: "w",
    application_id: "a",
    status: "completed",
    contract_type: "freelance",
    daily_wage: 18000,
    platform_fee: 5000,
    fee_status: "unpaid",
    checked_in_at: null,
    completion_requested_at: null,
    completed_at: null,
    created_at: "2026-06-01T00:00:00Z",
    updated_at: "2026-06-01T00:00:00Z",
    ...p,
  } as Matching;
}

describe("monthlyEarnings", () => {
  it("groups by YYYY-MM and sums wages, newest first", () => {
    const rows = monthlyEarnings([
      matching({ id: "1", work_date: "2026-05-10", daily_wage: 10000 }),
      matching({ id: "2", work_date: "2026-05-20", daily_wage: 12000 }),
      matching({ id: "3", work_date: "2026-06-02", daily_wage: 20000 }),
    ]);
    expect(rows).toEqual([
      { month: "2026-06", count: 1, total: 20000 },
      { month: "2026-05", count: 2, total: 22000 },
    ]);
  });

  it("falls back to completed_at when work_date missing and skips dateless rows", () => {
    const rows = monthlyEarnings([
      matching({ id: "1", work_date: null, completed_at: "2026-04-15T09:00:00Z", daily_wage: 9000 }),
      matching({ id: "2", work_date: null, completed_at: null, daily_wage: 9999 }),
    ]);
    expect(rows).toEqual([{ month: "2026-04", count: 1, total: 9000 }]);
  });
});

describe("jobInsights", () => {
  it("counts open/filled/closed buckets", () => {
    const stats = jobInsights([
      job({ status: "open" }),
      job({ status: "filled" }),
      job({ status: "closed" }),
      job({ status: "canceled" }),
    ]);
    expect(stats).toEqual({ total: 4, open: 1, filled: 1, closed: 2 });
  });
});

describe("completeness", () => {
  it("scores a sparse worker profile below 100 and lists missing keys", () => {
    const wp = {
      full_name: "",
      trades: [],
      years_experience: 0,
      prefecture: "",
      skills: [],
      qualifications: [],
      tools: [],
      bio: "",
      work_history: [],
    } as unknown as WorkerProfile;
    const c = workerCompleteness(wp);
    expect(c.pct).toBe(0);
    expect(c.missing).toContain("fullName");
    expect(c.missing).toContain("trades");
  });

  it("scores a full contractor profile at 100", () => {
    const cp = {
      company_name: "Acme",
      contact_person: "Taro",
      address: "Tokyo",
      bio: "We build",
    } as unknown as ContractorProfile;
    expect(contractorCompleteness(cp).pct).toBe(100);
  });
});

describe("recommendJobs", () => {
  const profile = { trades: ["大工"], prefecture: "東京都" } as unknown as WorkerProfile;

  it("returns [] with no profile", () => {
    expect(recommendJobs([job({})], null)).toEqual([]);
  });

  it("requires at least a trade match and ranks by score", () => {
    const match = job({ id: "match", trades: ["大工"], prefecture: "東京都", daily_wage: 25000 });
    const noTrade = job({ id: "noTrade", trades: ["塗装"], prefecture: "東京都" });
    const out = recommendJobs([noTrade, match], profile, 3);
    expect(out.map((j) => j.id)).toEqual(["match"]);
    expect(scoreJob(match, profile)).toBeGreaterThan(scoreJob(noTrade, profile));
  });
});

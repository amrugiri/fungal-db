// Client-safe: no file system access here.
import type { Status } from "./types";

const RANK: Status[] = ["conflict", "draft", "single_source", "peer_reviewed", "expert_verified"];

/** The weakest status among a set of claims: a section is only as checked as its least-checked claim. */
export function weakest(statuses: Status[]): Status {
  return statuses.reduce<Status>((w, s) => (RANK.indexOf(s) < RANK.indexOf(w) ? s : w), "expert_verified");
}

export const STATUS_LABEL: Record<Status, string> = {
  draft: "Draft",
  single_source: "Single source",
  peer_reviewed: "Peer reviewed",
  expert_verified: "Expert verified",
  conflict: "Sources disagree",
};

export const STATUS_CLASS: Record<Status, string> = {
  draft: "vmark--draft",
  single_source: "vmark--single",
  peer_reviewed: "vmark--peer",
  expert_verified: "vmark--expert",
  conflict: "vmark--conflict",
};

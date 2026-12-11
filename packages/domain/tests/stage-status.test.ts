import { describe, expect, it } from "vitest";
import { stageStatuses } from "../src/queries/stages";

const stages = ["a", "b", "c", "d"].map((id) => ({ id }));
const statusOf = (completed: string[]) => [...stageStatuses(stages, new Set(completed)).values()];

describe("stageStatuses (the unlock rule)", () => {
  it("opens only the first stage for a new player", () => {
    expect(statusOf([])).toEqual(["current", "locked", "locked", "locked"]);
  });

  it("makes the first uncompleted stage current", () => {
    expect(statusOf(["a", "b"])).toEqual(["completed", "completed", "current", "locked"]);
  });

  it("keeps a completed stage completed even after the current one", () => {
    expect(statusOf(["a", "c"])).toEqual(["completed", "current", "completed", "locked"]);
  });

  it("has no current stage when everything is done", () => {
    expect(statusOf(["a", "b", "c", "d"])).toEqual(["completed", "completed", "completed", "completed"]);
  });
});

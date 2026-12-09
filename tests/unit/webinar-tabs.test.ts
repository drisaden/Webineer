import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { partitionWebinarsBySchedule } from "../../src/lib/webinars/tab-classification";
import type { Webinar } from "../../src/types";

function makeWebinar(overrides: Partial<Webinar> = {}): Webinar {
  return {
    id: "w-1",
    workspaceId: "ws-1",
    slug: "test-webinar",
    title: "Test Webinar",
    description: "Description",
    type: "live",
    status: "scheduled",
    schedule: {
<<<<<<< HEAD
      id: "sched-1",
=======
>>>>>>> 64af568cd7d091ba386dde871e642b3ce89d7367
      startsAt: "2026-12-01T15:00:00.000Z",
      endsAt: "2026-12-01T16:00:00.000Z",
      timezone: "UTC",
    },
    videoSource: { id: "v-1", provider: "youtube", url: "https://www.youtube.com/watch?v=jNQXAC9IVRw", title: "Video", isEmbedded: true },
    presenterName: "Host",
    presenterTitle: "Speaker",
    createdAt: "2026-11-01T00:00:00.000Z",
    updatedAt: "2026-11-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("webinar tab classification", () => {
  const now = new Date("2026-11-29T12:00:00.000Z");

  test("classifies scheduled/live future webinars as upcoming and excludes drafts", () => {
    const { upcoming, past } = partitionWebinarsBySchedule(
      [
<<<<<<< HEAD
        makeWebinar({ id: "u1", status: "scheduled", schedule: { id: "s1", startsAt: "2026-12-02T12:00:00.000Z", endsAt: "2026-12-02T13:00:00.000Z", timezone: "UTC" } }),
        makeWebinar({ id: "u2", status: "scheduled", schedule: { id: "s2", startsAt: "2026-12-01T12:00:00.000Z", endsAt: "2026-12-01T13:00:00.000Z", timezone: "UTC" } }),
        makeWebinar({ id: "u3", status: "live", schedule: { id: "s3", startsAt: "2026-11-29T11:30:00.000Z", endsAt: "2026-11-29T12:30:00.000Z", timezone: "UTC" } }),
        makeWebinar({ id: "d1", status: "draft", schedule: { id: "s4", startsAt: "2026-12-03T12:00:00.000Z", endsAt: "2026-12-03T13:00:00.000Z", timezone: "UTC" } }),
=======
        makeWebinar({ id: "u1", status: "scheduled", schedule: { startsAt: "2026-12-02T12:00:00.000Z", endsAt: "2026-12-02T13:00:00.000Z", timezone: "UTC" } }),
        makeWebinar({ id: "u2", status: "scheduled", schedule: { startsAt: "2026-12-01T12:00:00.000Z", endsAt: "2026-12-01T13:00:00.000Z", timezone: "UTC" } }),
        makeWebinar({ id: "u3", status: "live", schedule: { startsAt: "2026-11-29T11:30:00.000Z", endsAt: "2026-11-29T12:30:00.000Z", timezone: "UTC" } }),
        makeWebinar({ id: "d1", status: "draft", schedule: { startsAt: "2026-12-03T12:00:00.000Z", endsAt: "2026-12-03T13:00:00.000Z", timezone: "UTC" } }),
>>>>>>> 64af568cd7d091ba386dde871e642b3ce89d7367
      ],
      now,
    );
    assert.deepEqual(
      upcoming.map((w) => w.id),
      ["u3", "u2", "u1"],
    );
    assert.equal(past.length, 0);
  });

  test("classifies completed webinars and elapsed schedules as past", () => {
    const { upcoming, past } = partitionWebinarsBySchedule(
      [
<<<<<<< HEAD
        makeWebinar({ id: "p1", status: "completed", schedule: { id: "s5", startsAt: "2026-11-20T12:00:00.000Z", endsAt: "2026-11-20T13:00:00.000Z", timezone: "UTC" } }),
        makeWebinar({ id: "p2", status: "scheduled", schedule: { id: "s6", startsAt: "2026-11-28T10:00:00.000Z", endsAt: "2026-11-28T11:00:00.000Z", timezone: "UTC" } }),
=======
        makeWebinar({ id: "p1", status: "completed", schedule: { startsAt: "2026-11-20T12:00:00.000Z", endsAt: "2026-11-20T13:00:00.000Z", timezone: "UTC" } }),
        makeWebinar({ id: "p2", status: "scheduled", schedule: { startsAt: "2026-11-28T10:00:00.000Z", endsAt: "2026-11-28T11:00:00.000Z", timezone: "UTC" } }),
>>>>>>> 64af568cd7d091ba386dde871e642b3ce89d7367
      ],
      now,
    );
    assert.equal(upcoming.length, 0);
    assert.deepEqual(
      past.map((w) => w.id),
      ["p2", "p1"],
    );
  });
});

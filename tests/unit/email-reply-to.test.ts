import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import {
  formatMailboxAddress,
  isValidEmailAddress,
  parseMailboxAddress,
  sendMail,
  smtpConfig,
} from "../../src/server/email/smtp";
import { supportContact } from "../../src/server/support/config";

const SMTP_PORT = 2545;
const HTTP_PORT = 2546;
const ctrl = (path: string) => fetch(`http://127.0.0.1:${HTTP_PORT}${path}`).then((r) => r.json());
type FakeMessage = { to: string[]; subject: string; headers: Record<string, string>; raw: string };
const messages = (): Promise<FakeMessage[]> => ctrl("/messages");

let smtpProc: ChildProcess;

before(async () => {
  smtpProc = spawn(process.execPath, ["tests/support/fake-smtp.mjs"], {
    env: {
      ...process.env,
      FAKE_SMTP_PORT: String(SMTP_PORT),
      FAKE_SMTP_HTTP: String(HTTP_PORT),
      FAKE_SMTP_USER: "mailer@example.test",
      FAKE_SMTP_PASS: "smtp-test-password",
    },
    stdio: "ignore",
  });
  for (let i = 0; i < 50; i++) {
    try {
      await ctrl("/reset");
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  throw new Error("fake smtp did not start");
});

after(() => {
  smtpProc?.kill();
});

beforeEach(async () => {
  await ctrl("/reset");
});

const baseEnv = (over: Record<string, string | undefined> = {}): Record<string, string | undefined> => ({
  SMTP_HOST: "127.0.0.1",
  SMTP_PORT: String(SMTP_PORT),
  SMTP_SECURE: "false",
  SMTP_ALLOW_INSECURE: "true",
  SMTP_USER: "mailer@example.test",
  SMTP_PASS: "smtp-test-password",
  SMTP_FROM: "Webineer <no-reply@example.test>",
  ...over,
});

describe("SMTP Reply-To validation and delivery", () => {
  test("parses valid plain and named mailbox addresses", () => {
    assert.deepEqual(parseMailboxAddress("Support@Example.com"), { name: null, address: "support@example.com" });
    assert.deepEqual(parseMailboxAddress('"Webineer Support" <Help@Example.com>'), {
      name: "Webineer Support",
      address: "help@example.com",
    });
    assert.equal(formatMailboxAddress("User@Example.com", "Jane Doe"), "Jane Doe <user@example.com>");
  });

  test("rejects malformed addresses and CRLF header injection", () => {
    assert.equal(isValidEmailAddress("not-an-email"), false);
    assert.equal(isValidEmailAddress("a@b"), false);
    assert.equal(isValidEmailAddress("user@example.com\r\nBcc: evil@example.com"), false);
    assert.equal(parseMailboxAddress("user@example.com\nBcc: evil@example.com"), null);
    assert.equal(parseMailboxAddress("Name <bad-email>"), null);
    assert.equal(formatMailboxAddress("user@example.com", "Bad\r\nName"), "user@example.com");

    const cfg = smtpConfig(baseEnv({ SMTP_REPLY_TO: "support@example.test\r\nBcc: attacker@evil.test" }));
    assert.ok(cfg);
    assert.equal(cfg.replyTo, null);

    const badCfg = smtpConfig(baseEnv({ SMTP_REPLY_TO: "invalid-address" }));
    assert.ok(badCfg);
    assert.equal(badCfg.replyTo, null);
  });

  test("sends SMTP_REPLY_TO as outbound Reply-To header", async () => {
    const cfg = smtpConfig(baseEnv({ SMTP_REPLY_TO: "Support Desk <support@example.test>" }));
    assert.ok(cfg);
    assert.equal(cfg.replyTo, "Support Desk <support@example.test>");

    await sendMail(cfg, {
      to: "attendee@example.test",
      toName: "Attendee",
      subject: "Your registration",
      html: "<p>Welcome</p>",
      text: "Welcome",
    });

    const [msg] = await messages();
    assert.ok(msg);
    assert.match(msg.headers["reply-to"] ?? "", /support@example\.test/i);
  });

  test("per-message replyTo overrides SMTP_REPLY_TO for support conversations and rejects injection", async () => {
    const cfg = smtpConfig(baseEnv({ SMTP_REPLY_TO: "support@example.test" }));
    assert.ok(cfg);

    await sendMail(cfg, {
      to: "support@example.test",
      subject: "[SUP-1001] New request",
      replyTo: formatMailboxAddress("requester@example.test", "Requester Name"),
      html: "<p>Help please</p>",
      text: "Help please",
    });

    const [msg] = await messages();
    assert.ok(msg);
    assert.match(msg.headers["reply-to"] ?? "", /requester@example\.test/i);

    await assert.rejects(
      () =>
        sendMail(cfg, {
          to: "support@example.test",
          subject: "Injected",
          replyTo: "requester@example.test\r\nBcc: evil@example.test",
          html: "<p>x</p>",
          text: "x",
        }),
      /Invalid Reply-To/i,
    );
  });

  test("supportContact ignores injected SUPPORT_EMAIL and falls back safely", () => {
    const contact = supportContact({
      SUPPORT_EMAIL: "support@example.test\r\nBcc: evil@example.test",
      SMTP_REPLY_TO: "replies@example.test",
      SMTP_FROM: "no-reply@example.test",
    });
    assert.equal(contact.email, "replies@example.test");
  });
});

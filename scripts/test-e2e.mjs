import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";

const TEST_DB = path.join(process.cwd(), "data", "e2e-test.db");

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 3456;
      srv.close(() => resolve(port));
    });
  });
}

function cleanupDb() {
  for (const suffix of ["", "-wal", "-shm"]) {
    const file = `${TEST_DB}${suffix}`;
    if (fs.existsSync(file)) {
      fs.unlinkSync(file);
    }
  }
}

async function waitForServer(baseUrl, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Server at ${baseUrl} did not become ready within ${timeoutMs}ms`);
}

function startNextServer({ port, mode, envExtra = {} }) {
  const nextBin = path.join(
    process.cwd(),
    "node_modules",
    "next",
    "dist",
    "bin",
    "next"
  );

  const child = spawn(
    process.execPath,
    [nextBin, mode, "-p", String(port), "-H", "127.0.0.1"],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        SQLITE_DB_PATH: TEST_DB,
        ...envExtra,
      },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );

  let logs = "";
  child.stdout.on("data", (d) => {
    logs += d.toString();
  });
  child.stderr.on("data", (d) => {
    logs += d.toString();
  });

  return {
    child,
    getLogs: () => logs,
    stop: async () => {
      if (child.killed) return;
      if (process.platform === "win32") {
        spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
          stdio: "ignore",
        });
      } else {
        child.kill("SIGTERM");
      }
      await new Promise((r) => setTimeout(r, 500));
    },
  };
}

async function run() {
  cleanupDb();

  // =========================================================================
  // PHASE 1: Production build server (pre-midnight real clock)
  // =========================================================================
  console.log("\n[Phase 1] Starting production server (pre-midnight locked state)...");
  const prodPort = await getFreePort();
  const prodBase = `http://127.0.0.1:${prodPort}`;
  const prodServer = startNextServer({ port: prodPort, mode: "start" });

  let ayushiSlug = "";
  let ayushiToken = "";
  let harshSlug = "";
  let harshToken = "";
  const secretPhrase = "SECRET_MIDNIGHT_PHRASE_DO_NOT_LEAK_9981";

  try {
    await waitForServer(prodBase);

    // 1. Verify health & exact global unlock timestamp (Jan 1 2027 00:00 IST = 2026-12-31T18:30:00.000Z)
    const health = await (await fetch(`${prodBase}/api/health`)).json();
    assert.equal(health.status, "ok");
    assert.equal(health.unlockAt, "2026-12-31T18:30:00.000Z");
    assert.equal(health.isUnlocked, false, "Capsule must be locked before Jan 1, 2027 IST");
    console.log("  ✓ Health & global IST unlock timestamp verified");

    // 2. Create two independent collections
    const createA = await fetch(`${prodBase}/api/collections`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipientName: "Ayushi" }),
    });
    assert.equal(createA.status, 201);
    const dataA = await createA.json();
    ayushiSlug = dataA.collection.publicSlug;
    ayushiToken = dataA.ownerToken;
    assert.match(ayushiSlug, /^ayushi-[a-z0-9]+$/);
    assert.ok(ayushiToken.length >= 32);

    const createH = await fetch(`${prodBase}/api/collections`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipientName: "Harsh" }),
    });
    assert.equal(createH.status, 201);
    const dataH = await createH.json();
    harshSlug = dataH.collection.publicSlug;
    harshToken = dataH.ownerToken;
    assert.notEqual(ayushiSlug, harshSlug);
    assert.notEqual(ayushiToken, harshToken);
    console.log(`  ✓ Created independent capsules: /a/${ayushiSlug} & /a/${harshSlug}`);

    // 3. Submit named message + anonymous message
    const msg1Res = await fetch(`${prodBase}/api/collections/${ayushiSlug}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        senderName: "Meera",
        isAnonymous: false,
        messageTitle: "To 2027!",
        messageContent: `Happy memories ahead! ${secretPhrase}`,
      }),
    });
    assert.equal(msg1Res.status, 201);
    const msg1Data = await msg1Res.json();
    assert.equal(msg1Data.messageCount, 1);

    const msg2Res = await fetch(`${prodBase}/api/collections/${ayushiSlug}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        senderName: "ShouldBeIgnored",
        isAnonymous: true,
        messageTitle: "",
        messageContent: "A quiet anonymous note for your 2027.",
      }),
    });
    assert.equal(msg2Res.status, 201);
    const msg2Data = await msg2Res.json();
    assert.equal(msg2Data.messageCount, 2);
    console.log("  ✓ Named and anonymous messages submitted");

    // 4. Duplicate submission protection
    const dupRes = await fetch(`${prodBase}/api/collections/${ayushiSlug}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        senderName: "Meera",
        isAnonymous: false,
        messageTitle: "To 2027!",
        messageContent: `Happy memories ahead! ${secretPhrase}`,
      }),
    });
    assert.equal(dupRes.status, 409);
    console.log("  ✓ Duplicate submission rejected (409 Conflict)");

    // 5. Word limit enforcement (5000 allowed, 5001 rejected)
    const words5001 = Array.from({ length: 5001 }, () => "wish").join(" ");
    const overLimitRes = await fetch(`${prodBase}/api/collections/${ayushiSlug}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        senderName: "Wordy",
        isAnonymous: false,
        messageContent: words5001,
      }),
    });
    assert.equal(overLimitRes.status, 400);

    const words5000 = Array.from({ length: 5000 }, () => "star").join(" ");
    const exactLimitRes = await fetch(`${prodBase}/api/collections/${ayushiSlug}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        senderName: "Poet",
        isAnonymous: false,
        messageContent: words5000,
      }),
    });
    assert.equal(exactLimitRes.status, 201);
    console.log("  ✓ 5,000-word limit strictly enforced (5000 ok, 5001 rejected)");

    // 6. CRITICAL PRIVACY: No message content leaked via APIs or SSR HTML before midnight
    const pubApi = await (await fetch(`${prodBase}/api/collections/${ayushiSlug}`)).json();
    assert.equal(pubApi.isUnlocked, false);
    assert.equal(pubApi.messageCount, 3);
    assert.equal(pubApi.messages, undefined);
    assert.equal(pubApi.collection.ownerTokenHash, undefined);

    const lockedMsgsApi = await fetch(`${prodBase}/api/collections/${ayushiSlug}/messages`);
    assert.equal(lockedMsgsApi.status, 403);
    const lockedMsgsBody = await lockedMsgsApi.text();
    assert.ok(!lockedMsgsBody.includes(secretPhrase), "Locked API leaked message content!");

    const publicHtml = await (await fetch(`${prodBase}/a/${ayushiSlug}`)).text();
    assert.ok(publicHtml.includes("Ayushi"));
    assert.ok(!publicHtml.includes(secretPhrase), "Public SSR HTML leaked message content!");
    assert.ok(!publicHtml.includes(ayushiToken), "Public SSR HTML leaked owner token!");

    const ownerApi = await (await fetch(`${prodBase}/api/manage/${ayushiToken}`)).json();
    assert.equal(ownerApi.isUnlocked, false);
    assert.equal(ownerApi.messageCount, 3);
    assert.deepEqual(ownerApi.messages, []);

    const ownerHtml = await (await fetch(`${prodBase}/manage/${ayushiToken}`)).text();
    assert.ok(!ownerHtml.includes(secretPhrase), "Owner SSR HTML leaked message before midnight!");
    console.log("  ✓ Zero message/token leakage across APIs and SSR HTML before midnight");

    // 7. Cross-collection isolation
    const harshOwner = await (await fetch(`${prodBase}/api/manage/${harshToken}`)).json();
    assert.equal(harshOwner.collection.publicSlug, harshSlug);
    assert.equal(harshOwner.messageCount, 0);
    const badOwner = await fetch(`${prodBase}/api/manage/${ayushiToken}wrong`);
    assert.equal(badOwner.status, 404);
    console.log("  ✓ Owner token isolation verified");
  } catch (err) {
    console.error("Phase 1 server logs:\n", prodServer.getLogs());
    throw err;
  } finally {
    await prodServer.stop();
  }

  // =========================================================================
  // PHASE 2: Post-midnight unlock test (2027-01-01 00:00:05 IST)
  // =========================================================================
  console.log("\n[Phase 2] Testing midnight unlock at 2027-01-01T00:00:05+05:30...");
  const unlockPort = await getFreePort();
  const unlockBase = `http://127.0.0.1:${unlockPort}`;
  const unlockServer = startNextServer({
    port: unlockPort,
    mode: "dev",
    envExtra: {
      TEST_NOW_ISO: "2027-01-01T00:00:05+05:30",
    },
  });

  try {
    await waitForServer(unlockBase);

    const timeData = await (await fetch(`${unlockBase}/api/time`)).json();
    assert.equal(timeData.isUnlocked, true);

    const unlockedRes = await fetch(`${unlockBase}/api/collections/${ayushiSlug}/messages`);
    assert.equal(unlockedRes.status, 200);
    const unlockedData = await unlockedRes.json();
    assert.equal(unlockedData.isUnlocked, true);
    assert.equal(unlockedData.messages.length, 3);
    assert.equal(unlockedData.messages[0].senderName, "Meera");
    assert.ok(unlockedData.messages[0].messageContent.includes(secretPhrase));
    assert.equal(unlockedData.messages[1].isAnonymous, true);
    assert.equal(unlockedData.messages[1].senderName, "Anonymous");

    const ownerUnlocked = await (await fetch(`${unlockBase}/api/manage/${ayushiToken}`)).json();
    assert.equal(ownerUnlocked.isUnlocked, true);
    assert.equal(ownerUnlocked.messages.length, 3);

    const unlockedHtml = await (await fetch(`${unlockBase}/a/${ayushiSlug}`)).text();
    const cleanUnlockedHtml = unlockedHtml.replace(/<!--[\s\S]*?-->/g, "");
    assert.ok(cleanUnlockedHtml.includes("Happy New Year, Ayushi!"));
    assert.ok(cleanUnlockedHtml.includes(secretPhrase));
    console.log("  ✓ Midnight unlock verified via public & owner APIs and SSR page");

    // 8. Owner deletion test (Harsh's capsule stays intact)
    const delRes = await fetch(`${unlockBase}/api/manage/${ayushiToken}`, {
      method: "DELETE",
    });
    assert.equal(delRes.status, 200);

    const afterDelPublic = await fetch(`${unlockBase}/api/collections/${ayushiSlug}`);
    assert.equal(afterDelPublic.status, 404);

    const harshStillExists = await fetch(`${unlockBase}/api/collections/${harshSlug}`);
    assert.equal(harshStillExists.status, 200);
    console.log("  ✓ Owner deletion cascades cleanly without affecting other capsules");
  } catch (err) {
    console.error("Phase 2 server logs:\n", unlockServer.getLogs());
    throw err;
  } finally {
    await unlockServer.stop();
    cleanupDb();
  }

  console.log("\nALL E2E TESTS PASSED SUCCESSFULLY!\n");
}

run().catch((err) => {
  console.error("\nE2E TEST FAILED:", err);
  cleanupDb();
  process.exit(1);
});

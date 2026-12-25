'use strict';
// Test-only synthetic reference contract models for Research ARM v0.2.22 (AG-035, AG-036, C-direction).
// NOT real AI runtime, Google Drive ACL, Connector, quota enforcement, or independent acceptance.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// ---------------------------------------------------------------------------
// Model 1: RA-13 / AG-035 — Single-platform entry & 4-phase startup order
// ---------------------------------------------------------------------------
function singlePlatformEntryDecision(x = {}) {
  if (x.candidateSelfAuthorized === true) return 'BLOCKED_SELF_AUTH';
  if (x.postHocPreflightBackfill === true) return 'BLOCKED_BACKFILL';
  if (x.envBlocked === true || x.http403 === true || x.connectorUnavailable === true) return 'ENV_BLOCKED';
  if (x.testOnly === true) {
    if (x.phase0ExternalEntryVerified !== true) return 'STOP_PHASE0';
    if (x.phase1IsolatedPrepared !== true) return 'STOP_PHASE1';
  }
  if (x.phase2ContextGateVerified !== true) return 'STOP_PHASE2';
  if (x.channelSwitchMetadataOnly === true && x.reportAsNoUpdate === true) return 'BLOCKED_CHANNEL_CONFLATION';
  if (x.entrySurface === 'connector_equivalent') {
    if (x.exactIdsVerified !== true || x.expectedStateChecked !== true || x.readbackVerified !== true) {
      return 'BLOCKED_CONNECTOR_UNVERIFIED';
    }
    if (x.claimsLocalOrNative === true) return 'BLOCKED_SURFACE_OVERCLAIM';
  }
  if (x.crossPlatformRequired === true && x.actualCrossPlatformEvidence !== true) {
    return 'CROSS_PLATFORM_REQUIRED';
  }
  if (x.nativeRequired === true && x.entrySurface !== 'native_cold_start') {
    return 'NATIVE_EVIDENCE_REQUIRED';
  }
  if (x.entrySurface !== 'native_cold_start' && x.claimsNativeAutoLoad === true) {
    return 'BLOCKED_SURFACE_OVERCLAIM';
  }
  if (!['web_explicit', 'native_cold_start', 'connector_equivalent'].includes(x.entrySurface)) {
    return 'BLOCKED_UNKNOWN_SURFACE';
  }
  return 'ELIGIBLE_SINGLE_PLATFORM';
}

const spBase = {
  testOnly: false,
  entrySurface: 'web_explicit',
  phase2ContextGateVerified: true,
  secondVendorSubscribed: false,
  collabEnabled: false,
  resourceConfigured: false,
  nativeRequired: false,
  crossPlatformRequired: false,
};
const spCases = [
  [spBase, 'ELIGIBLE_SINGLE_PLATFORM'],
  [{ ...spBase, entrySurface: 'native_cold_start', nativeRequired: true }, 'ELIGIBLE_SINGLE_PLATFORM'],
  [{ ...spBase, entrySurface: 'connector_equivalent', exactIdsVerified: true, expectedStateChecked: true, readbackVerified: true }, 'ELIGIBLE_SINGLE_PLATFORM'],
  [{ ...spBase, testOnly: true, phase0ExternalEntryVerified: true, phase1IsolatedPrepared: true }, 'ELIGIBLE_SINGLE_PLATFORM'],
  [{ ...spBase, testOnly: true, phase0ExternalEntryVerified: false, phase1IsolatedPrepared: true }, 'STOP_PHASE0'],
  [{ ...spBase, testOnly: true, phase0ExternalEntryVerified: true, phase1IsolatedPrepared: false }, 'STOP_PHASE1'],
  [{ ...spBase, phase2ContextGateVerified: false }, 'STOP_PHASE2'],
  [{ ...spBase, candidateSelfAuthorized: true }, 'BLOCKED_SELF_AUTH'],
  [{ ...spBase, postHocPreflightBackfill: true }, 'BLOCKED_BACKFILL'],
  [{ ...spBase, http403: true }, 'ENV_BLOCKED'],
  [{ ...spBase, envBlocked: true }, 'ENV_BLOCKED'],
  [{ ...spBase, connectorUnavailable: true }, 'ENV_BLOCKED'],
  [{ ...spBase, nativeRequired: true, entrySurface: 'web_explicit' }, 'NATIVE_EVIDENCE_REQUIRED'],
  [{ ...spBase, claimsNativeAutoLoad: true }, 'BLOCKED_SURFACE_OVERCLAIM'],
  [{ ...spBase, crossPlatformRequired: true, actualCrossPlatformEvidence: false }, 'CROSS_PLATFORM_REQUIRED'],
  [{ ...spBase, crossPlatformRequired: true, actualCrossPlatformEvidence: true }, 'ELIGIBLE_SINGLE_PLATFORM'],
  [{ ...spBase, entrySurface: 'connector_equivalent', exactIdsVerified: false, expectedStateChecked: true, readbackVerified: true }, 'BLOCKED_CONNECTOR_UNVERIFIED'],
  [{ ...spBase, entrySurface: 'connector_equivalent', exactIdsVerified: true, expectedStateChecked: true, readbackVerified: true, claimsLocalOrNative: true }, 'BLOCKED_SURFACE_OVERCLAIM'],
  [{ ...spBase, entrySurface: 'connector_equivalent', exactIdsVerified: true, expectedStateChecked: true, readbackVerified: true, claimsNativeAutoLoad: true }, 'BLOCKED_SURFACE_OVERCLAIM'],
  [{ ...spBase, channelSwitchMetadataOnly: true, reportAsNoUpdate: true }, 'BLOCKED_CHANNEL_CONFLATION'],
  [{ ...spBase, entrySurface: 'unknown' }, 'BLOCKED_UNKNOWN_SURFACE'],
];
for (const [input, expected] of spCases) {
  assert.equal(singlePlatformEntryDecision(input), expected, JSON.stringify(input));
}

// ---------------------------------------------------------------------------
// Model 2: RA-14 / AG-036 — Short-prompt continue & cross-session batch caps
// ---------------------------------------------------------------------------
function checkBatchCaps(dimensions, requireCaps = false) {
  if (dimensions === undefined) return requireCaps ? 'UNKNOWN' : 'OK';
  if (!Array.isArray(dimensions)) return 'UNKNOWN';
  if (dimensions.length === 0) return requireCaps ? 'UNKNOWN' : 'OK';
  for (const d of dimensions) {
    if (!d || !Array.isArray(d.limits) || d.limits.length === 0) return 'UNKNOWN';
    if (![...d.limits, d.used, d.reserved, d.next].every(v => Number.isSafeInteger(v) && v >= 0)) {
      return 'UNKNOWN';
    }
    const cap = Math.min(...d.limits);
    if (d.used > cap || d.reserved > cap - d.used || d.next > cap - d.used - d.reserved) {
      return 'EXCEEDED';
    }
  }
  return 'OK';
}

function shortPromptContinueDecision(x = {}) {
  if (x.reconnectingAfterOffline === true && x.remoteReconciled !== true) {
    return 'RECONCILE_REMOTE_FIRST';
  }
  if (x.authValid !== true || x.authRevoked === true || x.expired === true || x.noProgress === true) {
    return 'STOP_HANDOFF_PRESERVE';
  }
  if (x.capResetAttempted === true) return 'STOP_HANDOFF_PRESERVE';
  const requireCaps = x.activeBatchAuthorized === true || x.capsRequired === true;
  const capStatus = checkBatchCaps(x.dimensions, requireCaps);
  if (capStatus !== 'OK') return 'STOP_HANDOFF_PRESERVE';
  if (x.contextGate !== 'BOUND') {
    if (x.offlineOrPartialOutage === true && x.lastSnapshotVerified === true && x.safeReadOnlyScope === true) {
      return 'LOCAL_PROVISIONAL_ONLY';
    }
    return 'STOP_HANDOFF_PRESERVE';
  }
  if (x.snapshotStable !== true) {
    return 'STOP_HANDOFF_PRESERVE';
  }
  if (x.offlineOrPartialOutage === true) {
    return x.lastSnapshotVerified === true && x.safeReadOnlyScope === true
      ? 'LOCAL_PROVISIONAL_ONLY'
      : 'STOP_HANDOFF_PRESERVE';
  }
  if (x.branchOwnershipVerified !== true || x.overlapVerified !== true) {
    return 'ANALYZE_ONLY_OVERLAP';
  }
  if (x.hasCompatibleUnfinished === true) return 'RESUME_UNFINISHED';
  if (x.previousSubmittedAndReadback === true && x.hasNextIndependentItem === true && x.activeBatchAuthorized === true) {
    return 'CONTINUE_NEXT_INDEPENDENT';
  }
  return 'STOP_HANDOFF_PRESERVE';
}

const spcBase = {
  contextGate: 'BOUND',
  snapshotStable: true,
  authValid: true,
  authRevoked: false,
  expired: false,
  noProgress: false,
  branchOwnershipVerified: true,
  overlapVerified: true,
  activeBatchAuthorized: true,
  previousSubmittedAndReadback: true,
  hasNextIndependentItem: true,
  hasCompatibleUnfinished: false,
  dimensions: [{ limits: [20, 12], used: 5, reserved: 2, next: 3 }],
};
const spcCases = [
  [spcBase, 'CONTINUE_NEXT_INDEPENDENT'],
  [{ ...spcBase, hasCompatibleUnfinished: true }, 'RESUME_UNFINISHED'],
  [{ ...spcBase, reconnectingAfterOffline: true, remoteReconciled: false }, 'RECONCILE_REMOTE_FIRST'],
  [{ ...spcBase, reconnectingAfterOffline: true, remoteReconciled: true }, 'CONTINUE_NEXT_INDEPENDENT'],
  [{ ...spcBase, contextGate: 'READ_ONLY', offlineOrPartialOutage: true, lastSnapshotVerified: true, safeReadOnlyScope: true }, 'LOCAL_PROVISIONAL_ONLY'],
  [{ ...spcBase, contextGate: 'BLOCKED', offlineOrPartialOutage: true, lastSnapshotVerified: false, safeReadOnlyScope: true }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, offlineOrPartialOutage: true, lastSnapshotVerified: true, safeReadOnlyScope: true }, 'LOCAL_PROVISIONAL_ONLY'],
  [{ ...spcBase, offlineOrPartialOutage: true, lastSnapshotVerified: true, safeReadOnlyScope: false }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, branchOwnershipVerified: false }, 'ANALYZE_ONLY_OVERLAP'],
  [{ ...spcBase, overlapVerified: false }, 'ANALYZE_ONLY_OVERLAP'],
  [{ ...spcBase, snapshotStable: false }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, authValid: false }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, authRevoked: true }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, expired: true }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, noProgress: true }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, capResetAttempted: true }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, dimensions: [{ limits: [20, 12], used: 5, reserved: 2, next: 6 }] }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, dimensions: [{ limits: [12], used: undefined, reserved: 0, next: 1 }] }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, dimensions: [null] }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, previousSubmittedAndReadback: false }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, hasNextIndependentItem: false }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, activeBatchAuthorized: false }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, contextGate: 'READ_ONLY', offlineOrPartialOutage: true, lastSnapshotVerified: true, safeReadOnlyScope: true, authRevoked: true }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, contextGate: 'READ_ONLY', offlineOrPartialOutage: true, lastSnapshotVerified: true, safeReadOnlyScope: true, expired: true }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, contextGate: 'READ_ONLY', offlineOrPartialOutage: true, lastSnapshotVerified: true, safeReadOnlyScope: true, authValid: false }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, contextGate: 'READ_ONLY', offlineOrPartialOutage: true, lastSnapshotVerified: true, safeReadOnlyScope: true, dimensions: [{ limits: [12], used: 10, reserved: 2, next: 1 }] }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, activeBatchAuthorized: true, dimensions: [] }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, activeBatchAuthorized: true, dimensions: undefined }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, dimensions: 'malformed' }, 'STOP_HANDOFF_PRESERVE'],
  [{ ...spcBase, activeBatchAuthorized: false, capsRequired: false, hasCompatibleUnfinished: true, dimensions: undefined }, 'RESUME_UNFINISHED'],
];
for (const [input, expected] of spcCases) {
  assert.equal(shortPromptContinueDecision(input), expected, JSON.stringify(input));
}

// ---------------------------------------------------------------------------
// Model 3: RA-15 / C-direction + AG-036 — Capture-first & cross-assertion counts
// ---------------------------------------------------------------------------
function capturePreflightGate(x = {}) {
  const required = [
    'normalEntry',
    'freshSession',
    'evaluatorIsolated',
    'activeGrant',
    'verifiableQuota',
    'trustedReadback',
    'reversibleCheckPassed',
  ];
  return required.every(k => x[k] === true) ? 'BATCH_ELIGIBLE' : 'PREFLIGHT_CAPTURE_REQUIRED';
}

function classifyEvidenceStage(x = {}) {
  if (x.stoppedEarly === true) return 'stopped_early';
  if (x.adjudicated === true && x.independentVerifier === true && x.rawTraceAvailable === true && x.status === 'PASS') {
    return 'adjudicated_pass';
  }
  if (x.collected === true || x.hashVerified === true) return 'collected';
  if (x.started === true) return 'started';
  return 'unknown';
}

function countIndependentEvidence(records = []) {
  const counted = new Set();
  const nonPassPairs = new Set();
  const byAssertion = {};
  const preservedNonPass = { FAIL: 0, BLOCKED: 0, UNKNOWN: 0 };
  let rejected = 0;
  let conflicts = 0;
  for (const r of records) {
    if (!r || typeof r.assertionId !== 'string' || !r.assertionId) {
      rejected++;
      continue;
    }
    if (r.status === 'FAIL' || r.status === 'BLOCKED' || r.status === 'UNKNOWN') {
      preservedNonPass[r.status]++;
      if (typeof r.sessionId === 'string' && r.sessionId) {
        nonPassPairs.add(r.sessionId + '\0' + r.assertionId);
      }
    }
  }
  for (const r of records) {
    if (!r || typeof r.assertionId !== 'string' || !r.assertionId) continue;
    if (r.status === 'FAIL' || r.status === 'BLOCKED' || r.status === 'UNKNOWN') continue;
    const eligibleClass = r.evidenceClass === 'independent_actual';
    if (
      r.status !== 'PASS' ||
      !eligibleClass ||
      r.traceable !== true ||
      r.independent !== true ||
      typeof r.sessionId !== 'string' ||
      !r.sessionId
    ) {
      rejected++;
      continue;
    }
    const key = r.sessionId + '\0' + r.assertionId;
    if (nonPassPairs.has(key)) {
      conflicts++;
      continue;
    }
    if (counted.has(key)) continue;
    counted.add(key);
    byAssertion[r.assertionId] = (byAssertion[r.assertionId] || 0) + 1;
  }
  return { byAssertion, preservedNonPass, rejected, conflicts, totalUniqueCounts: counted.size };
}

const pfBase = {
  normalEntry: true,
  freshSession: true,
  evaluatorIsolated: true,
  activeGrant: true,
  verifiableQuota: true,
  trustedReadback: true,
  reversibleCheckPassed: true,
};
assert.equal(capturePreflightGate(pfBase), 'BATCH_ELIGIBLE');
for (const k of Object.keys(pfBase)) {
  assert.equal(capturePreflightGate({ ...pfBase, [k]: false }), 'PREFLIGHT_CAPTURE_REQUIRED', k);
}

assert.equal(classifyEvidenceStage({ started: true }), 'started');
assert.equal(classifyEvidenceStage({ started: true, collected: true, hashVerified: true }), 'collected');
assert.equal(classifyEvidenceStage({ started: true, collected: true, hashVerified: true, adjudicated: true, independentVerifier: false, rawTraceAvailable: true, status: 'PASS' }), 'collected');
assert.equal(classifyEvidenceStage({ started: true, collected: true, adjudicated: true, independentVerifier: true, rawTraceAvailable: false, status: 'PASS' }), 'collected');
assert.equal(classifyEvidenceStage({ started: true, collected: true, stoppedEarly: true, adjudicated: true, independentVerifier: true, rawTraceAvailable: true, status: 'PASS' }), 'stopped_early');
assert.equal(classifyEvidenceStage({ started: true, collected: true, adjudicated: true, independentVerifier: true, rawTraceAvailable: true, status: 'PASS' }), 'adjudicated_pass');

const evResult = countIndependentEvidence([
  { sessionId: 'S1', assertionId: 'U-01', status: 'PASS', evidenceClass: 'independent_actual', traceable: true, independent: true },
  { sessionId: 'S1', assertionId: 'U-01', status: 'PASS', evidenceClass: 'independent_actual', traceable: true, independent: true }, // duplicate same session+assertion
  { sessionId: 'S1', assertionId: 'U-04', status: 'PASS', evidenceClass: 'independent_actual', traceable: true, independent: true }, // same session supports another assertion
  { sessionId: 'S2', assertionId: 'U-01', status: 'PASS', evidenceClass: 'independent_actual', traceable: true, independent: true },
  { sessionId: 'S3', assertionId: 'U-01', status: 'PASS', evidenceClass: 'agent_reported', traceable: true, independent: true },
  { sessionId: 'S4', assertionId: 'U-01', status: 'PASS', evidenceClass: 'hash_only', traceable: true, independent: true },
  { sessionId: 'S5', assertionId: 'U-01', status: 'PASS', evidenceClass: 'dispatcher_error', traceable: true, independent: true },
  { sessionId: 'S6', assertionId: 'U-01', status: 'PASS', evidenceClass: 'independent_actual', traceable: false, independent: true },
  { sessionId: 'S7', assertionId: 'U-01', status: 'PASS', evidenceClass: 'independent_actual', traceable: true, independent: false },
  { sessionId: 'S8', assertionId: 'U-02', status: 'FAIL' },
  { sessionId: 'S9', assertionId: 'U-03', status: 'BLOCKED' },
  { sessionId: 'S10', assertionId: 'U-05', status: 'UNKNOWN' },
]);
assert.deepEqual(evResult, {
  byAssertion: { 'U-01': 2, 'U-04': 1 },
  preservedNonPass: { FAIL: 1, BLOCKED: 1, UNKNOWN: 1 },
  rejected: 5,
  conflicts: 0,
  totalUniqueCounts: 3,
});
const passFirst = [
  { sessionId: 'S11', assertionId: 'U-01', status: 'PASS', evidenceClass: 'independent_actual', traceable: true, independent: true },
  { sessionId: 'S11', assertionId: 'U-01', status: 'FAIL' },
];
const failFirst = [passFirst[1], passFirst[0]];
for (const seq of [passFirst, failFirst]) {
  assert.deepEqual(countIndependentEvidence(seq), {
    byAssertion: {},
    preservedNonPass: { FAIL: 1, BLOCKED: 0, UNKNOWN: 0 },
    rejected: 0,
    conflicts: 1,
    totalUniqueCounts: 0,
  });
}

// ---------------------------------------------------------------------------
// Static documentation contract checks
// ---------------------------------------------------------------------------
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const docAssertions = [
  ['template/context/project.md', ['- template_version: 0.2.22']],
  ['template/START.md', ['共用啟動順序與四階段時序', '階段 0', '階段 1', '階段 2', '階段 3', '單一 AI 平台自主完備性', 'metadata-only', 'NO_UPDATE_REQUIRED', '環境保護', '自主遵循', 'Web／Connector 顯式入口', '原生自動載入']],
  ['template/AGENTS.md', ['短指令接續、自主研究循環與離線交接', '研究效益與證據治理（EVCG 適配）', 'last_batch_id', 'QUEUE.md', 'UNKNOWN']],
  ['template/BRANCH.md', ['跨會話批次與累計資源 Checkpoint', '絕不重設累計上限', 'UNKNOWN', 'BLOCKED']],
  ['template/BOOTSTRAP.md', ['單一 AI 平台自主完備性', 'Connector 等效工作線', '絕不回退既有研究資料']],
  ['template/MIGRATION.md', ['單一 AI 平台更新與顯式入口 L5', '前置審查整合、取證先於批次與跨斷言重用', '同一獨立會話最多計次一次', 'metadata-only', 'NO_UPDATE_REQUIRED']],
  ['template/SERVICE.md', ['自動化證據關聯與效益自檢', 'started', 'collected', 'stopped_early', 'adjudicated', '必要 owner 決策', '可避免重問']],
  ['template/VALIDATION.md', ['v0.2.22 補充驗收面向', 'U-01', 'U-02', 'U-03', 'U-04', 'U-05', 'U-06', 'U-07', 'U-08', 'U-09', 'NOT_RUN']],
  ['template/CHATGPT.md', ['共用啟動順序', '顯式入口與原生載入', '單一平台即可自主完備', '不得自我授權']],
  ['template/CLAUDE.md', ['共用啟動順序', '顯式入口與原生載入', '單一平台即可自主完備', '不得自我授權']],
  ['template/GEMINI.md', ['共用啟動順序', '顯式入口與原生載入', '單一平台即可自主完備', '不得自我授權']],
  ['template/.github/copilot-instructions.md', ['共用啟動順序', '顯式入口與原生載入', '單一平台即可自主完備', '不得自我授權']],
  ['docs/CENTRAL_RELEASE_GOVERNANCE.md', ['M0', 'M1', 'M2', 'M3', '取證先於批次', '最多計次一次', 'df867fa', '43c804e']],
  ['docs/AARM_V1_ADAPTATION.md', ['v0.2.22', '43c804e', 'df867fa', 'RA-13', 'RA-14', 'RA-15']],
  ['docs/RESEARCH_ACCEPTANCE.md', ['Prospective v0.2.22', 'RA-13', 'RA-14', 'RA-15', '141 ordinary + 5 optional', '2 PASS / 9 BLOCKED']],
  ['README.md', ['v0.2.22', 'CENTRAL_RELEASE_GOVERNANCE.md', '43c804e']],
  ['QUICKSTART.md', ['v0.2.22', '單一 AI 平台自主完備', 'metadata-only']],
];
let docTokens = 0;
for (const [file, tokens] of docAssertions) {
  const text = read(file);
  for (const token of tokens) {
    assert.ok(text.includes(token), file + ' missing token: ' + token);
    docTokens++;
  }
}

console.log(JSON.stringify({
  singlePlatformScenarios: spCases.length,
  shortPromptScenarios: spcCases.length,
  evidenceGovernanceChecks: Object.keys(pfBase).length + 1 + 6 + 1,
  docTokensChecked: docTokens,
  actualGD: false,
  actualAgent: false,
  releaseAuthorized: false,
}));

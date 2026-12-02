// Append-only exact revision evidence. The 26 November registry and its release grants remain frozen.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { expandExplicitDecisionManifest, digestNormalizedEvents } from '../src/explicit-decisions.js';
import { expandMedicineFacultativeFixture } from '../src/medicine-publication-plan.js';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const dir=resolve(root,'qa/2026-2027-semester-1/intake-2026-12-01');
export const revisionRegistrySha256='f16e74dac9a7e05756e55cd1fc0add63304c199b4b6774ca7571fdbe00618d84';
const hash=b=>createHash('sha256').update(b).digest('hex');
const compare=(a,b)=>Number(a.groupId)-Number(b.groupId)||a.date.localeCompare(b.date)||(a.startTime??'').localeCompare(b.startTime??'')||(a.endTime??'').localeCompare(b.endTime??'')||a.discipline.localeCompare(b.discipline)||a.lessonType.localeCompare(b.lessonType)||a.sourceRef.locator.localeCompare(b.sourceRef.locator);
function registry() {
  const raw=readFileSync(resolve(dir,'registry.json'));
  assert.equal(hash(raw),revisionRegistrySha256,'revision registry identity changed');
  const r=JSON.parse(raw);
  assert.equal(r.schema,'kgmu-reviewed-revision-registry-v1');
  assert.equal(r.publicationAllowed,false);
  assert.equal(r.releaseGate,'REVIEW_REQUIRED');
  assert.equal(hash(readFileSync(resolve(root,r.predecessorRegistryPath))),r.baseRegistrySha256);
  assert.equal(Object.keys(r.sources).length,2);
  return r;
}
function loadPackage(sha,e) {
  const packed=readFileSync(resolve(dir,e.package));
  assert.equal(hash(packed),e.compressedSha256);
  const pkg=gunzipSync(packed,{maxOutputLength:16*1024*1024});
  assert.equal(hash(pkg),e.packageSha256);
  const b=JSON.parse(pkg), s=b.source, events=b.parsingResult.events;
  assert.equal(s.source.sha256,sha);
  assert.equal(s.source.byteLength,e.byteLength);
  assert.equal(s.source.url,e.sourceUrl);
  assert.equal(s.programId,e.program);
  assert.equal(s.course,e.course);
  assert.equal(s.academicPeriodId,'2026-2027-semester-1');
  assert.deepEqual(s.expectedGroupIds,e.expectedGroupIds);
  assert.equal(s.parserRulesVersion,e.parserRulesVersion);
  assert.equal(b.qaReport.decision,'pass');
  assert.equal(b.qaReport.candidateDigest,e.candidateDigest);
  assert.equal(digestNormalizedEvents(events),e.eventSetDigest);
  assert.equal(events.length,e.eventCount);
  assert.equal(new Set(events.map(x=>x.eventId)).size,events.length);
  assert.equal(events.filter(x=>x.facultativeId).length,e.facultativeCount);
  const counts={};for(const x of events)counts[x.groupId]=(counts[x.groupId]??0)+1;
  assert.deepEqual(counts,e.groupCounts);
  assert.equal(b.reviewOnly,true);
  assert.equal(b.releaseGate,'REVIEW_REQUIRED');
  assert([b,s.lifecycle,b.qaReport,b.semanticReview,e].every(x=>x.publicationAllowed===false));
  const prov=b.eventProvenanceById;
  assert.deepEqual(Object.keys(prov).sort(),events.map(x=>x.eventId).sort());
  for(const x of events) {
    const p=prov[x.eventId];
    assert.equal(p.sourceLocator,x.sourceRef.locator);
    assert(Array.isArray(p.appliedRules)&&p.appliedRules.length>0&&p.appliedRules.every(r=>b.semanticReview.rules.includes(r)));
  }
  if(e.program==='medicine') {
    const ctx={universityId:s.universityId,academicPeriodId:s.academicPeriodId,sourceId:s.source.sourceId};
    assert.deepEqual([...expandExplicitDecisionManifest(b.manifest,ctx),...expandMedicineFacultativeFixture(b.facultatives,ctx)].sort(compare),events);
  }
  const r94=events.filter(x=>prov[x.eventId].appliedRules.includes('R94')).map(x=>[x.groupId,x.date,x.sourceRef.locator]).sort();
  assert.deepEqual(r94,e.program==='dentistry'?[['191','2026-12-28','1 стомат.!B10#s2'],['191','2027-01-11','1 стомат.!B10#s2'],['191','2027-01-16','1 стомат.!B43#s1']]:[]);
  return b;
}
export function validateRevisionRegistry() {
  const r=registry();
  return Object.entries(r.sources).map(([sha,e])=>({sha,events:loadPackage(sha,e).parsingResult.events.length}));
}
export function buildRevisionReviewBundle(sourceBytes) {
  const sha=hash(sourceBytes),r=registry(),e=r.sources[sha];
  if(!e)return null;
  assert.equal(sourceBytes.length,e.byteLength);
  const bundle=loadPackage(sha,e);
  bundle.reviewedSource={repository:'gmarkov634-stack/kirov-gmu-calendar',fixtureId:bundle.source.fixtureId,
    sha256:sha,byteLength:e.byteLength,packageSha256:e.packageSha256,registrySha256:revisionRegistrySha256,
    candidateDigest:e.candidateDigest,eventSetDigest:e.eventSetDigest,mode:'EXACT_REVIEWED_REVISION_20261201',
    publicationAllowed:false,releaseGate:'REVIEW_REQUIRED'};
  return bundle;
}

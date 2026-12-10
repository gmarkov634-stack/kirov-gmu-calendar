import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {digestNormalizedEvents} from '../src/explicit-decisions.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const dir=resolve(root,'qa/2026-2027-semester-1/intake-2026-12-10');
const hash=b=>createHash('sha256').update(b).digest('hex');
const pin='7af168d2b8fd72004872f43330b6b35df6b3cf24b9682bf2d484be31eae3dd81';
export function build476ReviewBundle(bytes){
 const raw=readFileSync(resolve(dir,'registry.json'));assert.equal(hash(raw),pin);
 const r=JSON.parse(raw);assert.equal(r.publicationAllowed,false);assert.equal(r.releaseGate,'REVIEW_REQUIRED');
 assert.equal(hash(readFileSync(resolve(root,'qa/2026-2027-semester-1/intake-2026-12-01/registry.json'))),r.predecessorRegistrySha256);
 const h=hash(bytes),e=r.sources[h];if(!e)return null;
 assert.equal(bytes.length,e.byteLength);const z=readFileSync(resolve(dir,e.package));assert.equal(hash(z),e.compressedSha256);
 const p=gunzipSync(z,{maxOutputLength:16*1024*1024});assert.equal(hash(p),e.packageSha256);
 const b=JSON.parse(p),s=b.source,events=b.parsingResult.events;
 assert.equal(s.source.sha256,h);assert.equal(s.source.byteLength,bytes.length);assert.equal(s.source.url,e.sourceUrl);
 assert.equal(s.programId,e.program);assert.equal(s.course,e.course);assert.deepEqual(s.expectedGroupIds,e.expectedGroupIds);
 assert.equal(s.parserRulesVersion,e.parserRulesVersion);assert.equal(b.qaReport.candidateDigest,e.candidateDigest);
 assert.equal(digestNormalizedEvents(events),e.eventSetDigest);assert.equal(events.length,e.eventCount);
 assert.equal(new Set(events.map(x=>x.eventId)).size,events.length);
 assert(b.reviewOnly===true&&b.releaseGate==='REVIEW_REQUIRED'&&[b,s.lifecycle,b.semanticReview,b.qaReport,e].every(x=>x.publicationAllowed===false));
 assert.deepEqual(Object.keys(b.eventProvenanceById).sort(),events.map(x=>x.eventId).sort());
 const counts={};for(const x of events){counts[x.groupId]=(counts[x.groupId]??0)+1;const v=b.eventProvenanceById[x.eventId];assert.equal(v.sourceLocator,x.sourceRef.locator);assert(v.appliedRules.length&&v.appliedRules.every(y=>b.semanticReview.rules.includes(y)));}
 assert.deepEqual(counts,e.groupCounts);
 if(h==='1cc2c28666cc41c5c2daca4701b3aef809d15270f1e77722e7dae3b96987fc3f'){
   assert.deepEqual(b.manifest.sourceClassifications.r66SuppressedComputedOccurrences,[]);
   assert.equal(events.filter(x=>x.groupId==='201'&&x.date==='2026-12-18'&&x.sourceRef.locator==='2 леч.1!B34#s1'&&x.startTime==='14:10'&&x.endTime==='16:35').length,1);
 }
 b.reviewedSource={repository:'gmarkov634-stack/kirov-gmu-calendar',fixtureId:s.fixtureId,sha256:h,byteLength:e.byteLength,packageSha256:e.packageSha256,registrySha256:pin,candidateDigest:e.candidateDigest,eventSetDigest:e.eventSetDigest,mode:'EXACT_REVIEW_476',publicationAllowed:false,releaseGate:'REVIEW_REQUIRED'};
 return b;
}

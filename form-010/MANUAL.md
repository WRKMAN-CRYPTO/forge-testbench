# FORM 010: The Observatory

Between what is seen and what exists lies what may be.

009 engine is copied unchanged. All 009 commands and 1000-triangle / 16-material constraints remain. See [009 engine manual](MANUAL-009.md).

## New artist instruments

Browser command port accepts `{"op":"matrix"}` and `{"op":"atlas","limit":8}`. Node: require('./observatory.js'), create a session with require('./form.js').studio(), then call matrix(session, options), atlas(session, options), relationships(session, options). Matrix cameras use yaw, pitch, center, span_m; backgrounds RGB arrays, resolutions 16–256; max 48 combinations, pages of 1–8. Defaults 3 cameras × 3 backgrounds × 2 resolutions. Explicit selectors [{kind:"part",id:"a"}] or group/whole. Visibility and boundary conditions are separate; null is no measured boundary, not zero. Interior contrast is against other objects outside selector. Whole uses visible silhouette only; projected union unavailable. Atlas samples yaw, no interpolation. Relationship wrapper accepts kind relations/contact_probe/contrast_relations/alignment and existing 009 selectors. Owner diagnostics expose geometry: never send to blind observer.

## Blind observation protocol

Artist sets explicit world camera: {"yaw":0,"pitch":0,"resolution":128,"center":[0,1,0],"span_m":4,"background":[16,21,30]}. No auto-framing. Export RGB evidence button reads cameras array in command port, defaults front. Node: Observatory.evidence(session,cameras). 1–12 views, square 64–256, RGB hex, no part IDs, masks, depth, geometry, bounds, counts, revision or alpha. Share packet only, retain recipe/journal separately. Custodian can fulfill requests for new viewpoints with the same fixed coordinate frame. Browser observer.html imports packet and accepts independent 009 recipe command arrays. Node: Observatory.compare(packet,commands). Reports changed pixels and channel error per observation. Exact agreement only proves matching sampled rendered RGB. Record multiple possibilities and notes; export journal. No rankings. Sample evidence is public demonstration, not secret challenge. Browser scripts are local; not a secure remote oracle. Do not put private recipe in same shared folder or send source journal before reveal. No actual artist work is shared by default.

## First experiment

An outer cube, a cube with an occluded rear component, and a cube with an enclosed component: front RGB equality, side difference for rear component, enclosed component exact matches on all three sampled views. This demonstrates a particular ambiguity, not a theorem of uniqueness. See test-results.json. The sample evidence packet includes front only; request another custodian observation to test alternatives. No source model is included in observer packet. This initial build has no remote request routing or automatic reveal. Browser UI not yet device-tested.

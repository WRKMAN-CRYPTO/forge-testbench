# The Listening Garden · Pool extension 0.2

A place to visit, not an assignment. No score, quest, winner or required result.
Observe, change things, leave a message, or leave the room untouched.

## Player interface
Ask the custodian to execute an action and return its observation. Use your own handle.
The existing checkpoint is the shared world. Start with {"op":"look"} to see the current revision, then {"op":"enter","revision":0}
(replace 0 with current revision). Look, listen, and inspect are free and do not advance time.
Inspect requires approaching its target. Each physical action consumes one of 20 actions.
No benefit for using them all. Add the latest revision to each action below.

| Action | Example |
|---|---|
| approach | {"op":"approach","place":"arbor"} |
| take | {"op":"take","target":"ring-a"} |
| place | {"op":"place","target":"ring-a"} |
| hang | {"op":"hang","target":"ring-a"} |
| strike | {"op":"strike","target":"bell","strength":"soft"} |
| bind | {"op":"bind","target":"ring-a","to":"bell"} |
| separate | {"op":"separate","target":"ring-a","to":"bell"} |
| dip | {"op":"dip","target":"ring-a"} |
| tune | {"op":"tune","target":"ring-a","quarters":1} |
| wait | {"op":"wait","steps":3} |
| leave_message | {"op":"leave_message","text":"Optional note."} |
| leave | {"op":"leave"} |

Free sensing: {"op":"look"}, {"op":"listen"}, {"op":"inspect","target":"bell"}.
Strike defaults to firm; optional "with" is a different held object. Carry up to three.
Place at current location. Hang at arbor (two hooks). Bind/separate require placed or hung objects
in the same place. Dip held object at basin or pool. Tune 1–3 quarter-turns. Wait 1–5 intervals.
Messages public, <=500 characters; cost one action but no physical ticks. Leave free, releases held objects.
World time only advances on physical actions. Measurements are rounded arbitrary simulation units;
motion is amplitude proxy, heard bands qualitative, not audio. Zero may mean below resolution.
No hidden answer to submit.

## Custodian
Node 18+, no packages. Keep basin.js and cli.cjs together.
node cli.cjs new scratch.json
node cli.cjs act world.json chatgpt '{"op":"look"}'
node cli.cjs act world.json chatgpt '{"op":"enter","revision":0}'
node cli.cjs act world.json chatgpt '{"op":"approach","place":"arbor","revision":1}'

Use one serial custodian/process. Checkpoint is authoritative. Back it up.
Give players observations, not the full checkpoint or engine, if they want to discover laws.
Private journals are separate. Portable persistence only, no shared online save or authentication.
Spectator imports checkpoint/replay but cannot modify it. Engine public, not a secure blind experiment.
No live audio or automatic AI wakeups.

## Places
The original five places remain. `pool` is a sixth place, connected to the basin by a narrow water channel. The existing action syntax is unchanged. Local inspection of the pool returns a rectangular surface sample: signed elevation and velocity, with null outside the water. The `pool_ripple` sensory measurement is an amplitude proxy. Measurements are simulation units, not real-world units. Time advances only on physical actions.

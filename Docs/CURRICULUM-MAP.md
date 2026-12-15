# CURRICULUM MAP — every lesson becomes a level

This is the creative contract of AILG: each of the 40 chapters of the AI Mastery Knowledge Base (Dec 2026) gets a zone, a mechanic and a gate. Mechanics from here go into `Data/Curriculum.json` (`gameplay` field) and get built zone by zone (v0.3+).

Legend: **Fragment** = the lesson's teachable content (already shipped, data-driven). **Mechanic** = the playable embodiment (build order). **Gate** = the self-check (already shipped; questions live in Curriculum.json).

---

## Zone 00 — The Orientation Isle · "What am I even looking at?"

The hub island where every player starts, and where the game teaches its own controls.

| Lesson | Mechanic |
|---|---|
| O1 How to use this knowledge base | **The Trailhead.** You receive the Lab Notebook and learn the loop: study, play, check, unlock. The notebook is the game's save made visible. |
| O2 The five-layer mental model | **The Five-Layer Tower.** A literal tower: data (lab), model (lab), context (you), harness (you), product (you). Failing requests appear as glowing scrolls you must place on the correct floor — most "the model is bad" complaints land on floors 3–5. |
| O3 The verification protocol | **The Rumor Mill.** A detective room. Six checking tools on your belt (primary source, harness+date, capability vs cost, date window, independent sources, who benefits). Confident articles about a model that never shipped arrive on a conveyor; debunk the fake "Llama 5" paper. |

## Zone 01 — The Machine Room · "How does this thing work, roughly?"

Inside the machine itself, all brass and steam, where the fundamentals are literal machinery.

| Lesson | Mechanic |
|---|---|
| L01 What a model actually does | **The Token Press.** You operate the next-token predictor: probability chutes drop candidate tokens; you press the best one, and see fluent confidence appear over *wrong* continuations too. The confidence trap becomes a physical thing: the machine is equally confident lying. |
| L02 The attention budget and context rot | **The Attention Ledger.** A resource maze. You carry tokens as lanterns; the room's light falls as n² with what you carry. Retrieval precision fails first — distant signs fade before near ones. Compact at 60–70% occupancy or wander in the dark. |
| L03 Reasoning effort | **The Effort Dial.** A routing puzzle: task cards (extraction, analysis, debugging) arrive on belts; route each to low/medium/high effort lanes. Wrong routing shows two failure meters: slow+expensive on one side, missed subtlety on the other. |
| L04 The December 2026 model landscape | **The Model Gallery.** Trading-card gallery of the five tiers; you maintain a registry (id, tier, price, eval score, test date). Fake launch posts arrive; the O3 tools return. No Llama 5 card exists — trap buyers get burned. |

## Zone 02 — The Context Garden · "Why do my prompts work one day and fail the next?"

A cultivated garden where context is water: a budget you spend, not a container you fill.

| Lesson | Mechanic |
|---|---|
| L05 The seven rules of context engineering | **The Seven Gardeners.** Seven gardeners each enforce one rule (right altitude, judgement over rules, interfaces over examples, progressive disclosure, say it once, canonical examples, minimal tools). Your garden chokes on bloat; each gardener prunes a different weed. |
| L06 Prompting that still works | **The Prompt Forge.** A crafting bench: assemble prompts from the eight parts that work (deliverable, materials, audience, examples, abstention rule, constraints at both ends, reasoning shape...). The tip jar and threat chalkboard do nothing — literally no effect on output quality. |
| L07 Structured output and tool contracts | **The Contract Desk.** An assembly line where outputs are machine parts: JSON mode guarantees valid-but-wrong-field parts; function calling shapes the call; strict schema constrains the shape. Your parsers reject anything unversioned. |
| L08 Memory and progressive disclosure | **The Seed Vault.** Three silos (working, explicit, retrieved). Identity files (about-me, voice, anti-ai) unlock the vault's progressive disclosure: drawers open on demand, never all at once. |

## Zone 03 — The Agency District · "How do I get it to actually do things?"

A city where you hire agents. The district's health is your harness discipline.

| Lesson | Mechanic |
|---|---|
| L09 Agent anatomy and the harness | **The Harness Workshop.** Build an agent from six parts (model+effort, tools, context assembly, state, control loop, guardrails). The stopping condition must be installed *before* the run button appears. |
| L10 Orchestration patterns | **The Traffic Tower.** Route multi-agent traffic: builder+verifier in fresh contexts, lanes that don't edit the same files, Best-of-N with a real verifier or it doesn't launch. |
| L11 Long-running agents | **The Night Shift.** Shift-change handoff: your previous agent leaves a handover note; premature-completion gremlins declare "done" mid-feature. Tests get deleted if you don't guard them. |
| L12 MCP and the protocol layer | **The Protocol Plaza.** A trade port: stateless-core MCP servers behind a round-robin balancer; header routing gates; a malicious tool description tries to make your agent obey it. |
| L13 Computer use and browser agents | **The Puppet Theater.** DOM puppets (precise, cheap, auditable) vs vision puppets (works on anything, expensive, brittle). Fill → confirm → submit; human gate for money/identity. |
| L14 Agent skills | **The Skill Shelf.** Build skill directories (SKILL.md + scripts + references) with three-level disclosure. Bad skills trigger for everything or never at all. |

## Zone 04 — The Archives · "How do I make it know my stuff and stop inventing?"

A vast library-cave; mimics (hallucinations) imitate real books.

| Lesson | Mechanic |
|---|---|
| L15 RAG vs long context | **The Two Wings.** Choose an architecture per job: stuff the window, naive RAG, agentic RAG with a call cap (10× cost burners patrol the agentic wing). |
| L16 Retrieval pipeline design | **The Dig Site.** An assembly line of diggers: parse (columns survive!), chunk (self-sufficient, 200–800 tokens), retrieve (recall@50), rerank (nDCG@10), assemble. Fix layers in order. |
| L17 Grounding, citations, abstention | **The Citation Bridge.** Chasms crossed only by bridges built from grounded claims; document-level citations are weak ropes that snap when the claim isn't really on that page. An abstention door opens safely when evidence is missing. |
| L18 Knowledge engineering | **The Archive Forge.** Four knowledge kinds get four treatments: documents → RAG, structured data → queries (never embed prices), tribal knowledge → skills, judgment → examples + human review. |

## Zone 05 — The Proving Grounds · "How do I know it works, before and after I ship?"

A test range with courtrooms and control towers.

| Lesson | Mechanic |
|---|---|
| L19 Eval-driven development | **The Test Lab.** Evals are the specification: build graded case sets (golden, smoke, adversarial). A CI gate must actually block a deliberately broken change or the level fails. |
| L20 LLM-as-judge, reading benchmarks | **The Courtroom.** Cross-examine judges: consistent but measuring the wrong thing ("Reliability without Validity"). Benchmarks confess under oath: harness? effort? trials? who benefits? |
| L21 Observability, guardrails, incident response | **The Control Tower.** Three planes (observability, guardrails, evaluation) — buying one does not get you the others. Incident drills: trace fields (retrieved IDs, stated decision, reasoning share) are your evidence; never log raw PII. |

## Zone 06 — The Token Exchange · "Why is this expensive, and how do I make it cheap?"

A commodity market where tokens are currency.

| Lesson | Mechanic |
|---|---|
| L22 Token economics and caching | **The Trading Floor.** Prices fall, bills rise: usage volume is the villain. Caching is a warehouse mechanic: static-first loading protects your margins; cost-per-token vs cost-per-task ledgers. |
| L23 Routing and model selection | **The Freight Yard.** A classifier routes crates by task class, cascading on *checks* (schema fail, citation fail, low retrieval score), never on self-reported confidence. A frontier escape hatch sits at the far end. |
| L24 Fine-tuning, distillation, synthetic data | **The Forge Works.** The ladder: Prompt → RAG → Fine-tune → Distill; you may only climb when the rung below demonstrably fails. Fine-tune behaviour, not knowledge. |
| L25 Build vs buy, open weights | **The Market Row.** Four axes (model access, vendor count, platform, compute). API stalls win the frontier; open-weights stalls win residency and stable volume. Unit economics signs tell the truth. |

## Zone 07 — The Senses Quarter · "What about images, PDFs, voice and video?"

An artists' district of galleries, stages and ateliers.

| Lesson | Mechanic |
|---|---|
| L26 Vision and documents | **The Document Gallery.** Route easy/hard documents to cheap/expensive viewers or costs explode; store page+bbox provenance or the curator can't audit a single decision. |
| L27 Voice and the latency budget | **The Stage.** A rhythm game on the latency budget: STT → first LLM token → first TTS byte → first audio, keeping first audio under ~1s. Cascaded vs speech-to-speech bands trade control for speed. |
| L28 Image and video generation | **The Atelier.** Commission pieces by four production questions: deliverable, control, usable yield, provenance. |

## Zone 08 — The Firewall · "How does this hurt me, and what do I do?"

A fortress district under constant whisper-siege. The scariest zone, on purpose.

| Lesson | Mechanic |
|---|---|
| L29 Prompt injection | **The Whispering Fields.** Enemies whisper instructions inside untrusted text — documents, tool results, retrieved pages. No prompt charm protects you; only separation does. You lose the level if one agent both reads untrusted content and holds send permission. |
| L30 Sandboxing, permissions, the 2026 incidents | **The Keep.** Build a sandbox controlling four things (filesystem, network, execution, credentials) plus scope. Incidents replay as ghosts: the sandboxed part was safe, the unsandboxed helper had the credentials. |
| L31 Regulation, governance, oversight | **The Council Chamber.** File the AI Omnibus paperwork (dates matter: 2 Aug 2026 transparency, Dec 2027 high-risk, Aug 2028 Annex I), build the oversight board, keep humans on the uncomfortable decisions. |

## Zone 09 — The Workshop · "Just show me what to do on Monday."

Your own guild hall — the playbooks made personal.

| Lesson | Mechanic |
|---|---|
| L32 The personal power-user setup | **Your Bench.** A 90-minute, once: configure the workspace that persists. The gap between basic and power user is a checklist, not skill. |
| L33 Writing with your own voice | **The Writer's Desk.** Build the voice file from your own writing; AI-suggested ideas make outputs *more alike* — a similarity meter punishes delegation of "what to say". |
| L34 Deep research | **The Expedition Outfitter.** Plan-search-read-extract-synthesize-check-revise. Review the plan before it executes; ten minutes correcting the plan saves an hour correcting the report. |
| L35 Automation and enterprise rollout | **The Automation Factory.** Write the success criterion before the pilot (number, unit, date); automate task → workflow → decision in order; build the exception queue; measure time-to-resolve. |

## Zone 10 — The Summit · "Prove it, and teach it."

| Lesson | Mechanic |
|---|---|
| L36 Capstone tracks | **The Summit Trials.** The six capstones as six trials with acceptance criteria you can fail: measurement layer, retrieval rescue, safe agent (ten injection payloads), knowledge base, and more. |
| L37 Teaching this to laymen | **The Teaching Tower.** The finale: teach an NPC. Five takeaways, no vocabulary; lead with a failure, not a wow-demo. The NPC gets it wrong in exactly the places your understanding is thin — explaining correctly is the only way to finish the game. |

---

## Build order note

Zones 00–01 first (they teach the game and the machine), then follow the prereq graph in `Data/Curriculum.json`. Every mechanic above is implementable with the v0.1 systems (fragments + gates + subsystems) plus one bespoke actor per mechanic; `Docs/ARCHITECTURE.md` describes how to add those without touching the core.

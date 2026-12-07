# Play Lab · Two casual game prototypes

[Play in your browser](https://lavrentiy123.github.io/portfolio/) · [Standalone HTML source](index.html)

Play Lab is an AI-assisted portfolio prototype built with Codex. Both games use original levels and run from one HTML file in a desktop or mobile browser. Each has three levels, a move budget, undo, optional hints and a local playtest export.

| Prototype | Player decision | Hypothesis |
|---|---|---|
| **Bloom Circuit** | Rotate channels to water every flower. Lettered pairs turn together, so opening one branch can affect another. | A short routing level teaches the rules before linked turns introduce a meaningful planning decision. |
| **Moon Market** | Shift an entire row or column with wraparound and collect lines of matching fruit to fulfill visible orders. | A shared line shift creates setup moves, and the order gives players a reason to choose one match over another. |

## Playtest

1. Pick a game, open **Playtest tools**, and select **Hints available** or **Hints hidden** before starting.
2. Observe the first flower watered or first fruit collected toward the order, then level completion, moves left, retries and hint use.
3. Use **Export playtest JSON** to save the run. The file contains gameplay events, variant, attempt number and elapsed session time per attempt. It holds no names or contact data and is generated inside the browser.

For an initial directional comparison, assign different first-time testers to the two hint conditions within each game. Check completion, time to first objective progress and where people restart. Follow up by asking players to explain what linked tiles or wraparound did. Use this evidence to decide whether to change the tutorial, move budget or mechanic. There are no participant results yet.

## Implementation

The browser build keeps level data, move rules and rendering in one file with no external assets or dependencies. The routing board uses a reciprocal connection graph. The market detects overlapping matches as one set and uses seeded refills so the same starting board and moves reproduce the same play session. For an integration spike, the next step would be to move the game rules to the team's engine and map the playtest events to its analytics schema.

The prototype demonstrates game logic and interaction design. It does not claim integration into a shipped game.

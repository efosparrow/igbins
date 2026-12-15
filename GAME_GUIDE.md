# Igbins game guide: how to make and improve games

## 1. Before building
- Write the game in one sentence: what the child **does**. "Run, dodge and catch fruit" is a game. "Read a word and pick an answer" is a quiz.
- Pick one age group and one main action (swipe, tap or drag).
- Finish one good game before starting another.

## 2. Rules every game must pass
1. **Fun in 5 seconds.** One tap to start, no long instructions.
2. **No reading needed to play.** Show a moving hand, use pictures and speak the prompt.
3. **Every touch answers back** with movement, sound and something to see.
4. **Young children cannot lose.** A mistake is a funny wobble, then play continues.
5. **A clear goal** that is visible on screen, such as a filling bar.
6. **A celebration at the end**, and an easy way to play again.
7. **Phone first.** Upright screen, nothing stretched, big touch areas, the game fills the screen.
8. **Gets richer as you go.** Add one new thing at a time.

## 3. Art and sound
- Use the painted Igbins art, not emoji or plain circles, in finished games.
- A moving character needs animation frames: run (6 to 8), jump, hit and cheer, drawn from the angle the player sees. For a runner that means **from behind**.
- Layer the world (sky, village, road, roadside) so it has depth.
- Give each action its own sound. Provide a mute button.

## 4. Language and culture
- Edo words and recordings appear only after a fluent speaker has approved them.
- History claims need a reviewer. Label made-up story as made up.
- Confirm the licence and approval of all art before launch.
- No ads, chat or personal data. Recording a child needs a parent's consent.

## 5. How to improve a game
1. Build a small playable version.
2. Watch a child play it on a phone. Do not explain anything.
3. Note where they stop, look confused, smile or ask to play again.
4. Fix the **one** biggest problem.
5. Test again. Repeat.

A game is ready when the child starts it alone and asks for another turn.

## 6. Drum Run: where it stands
Built: lane changes, jumping, two difficulty levels, sounds, a tune, counting aloud, drum finale.

Not yet tested on a real phone. Next improvements, in order:
1. Fix whatever the first phone test shows.
2. Run animation seen from behind (needs new art).
3. Pause, mute and home buttons.
4. Reduced-motion setting (turn off screen shake).
5. More variety: market, forest and palace stages.
6. Save stars and badges.
7. Approved Edo number recordings for counting.

## 7. Adding Drum Run to the site
1. Copy `drum-run.html` into `public/`.
2. Link to `/drum-run.html` from the Games screen.
3. Bump `CACHE` in `public/sw.js`.
4. Deploy, then test on a phone.

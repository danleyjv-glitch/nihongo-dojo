# Adaptive learning

**Why:** spend the learner's time on what they're weak at, without them having to work out what that is.

**What changes**
- "Today's practice" on the home page: about ten minutes mixing due words, new words, missed lesson questions and listening sentences, with a line saying why.
- Missed lesson questions return after 1, 3, 7 and 16 days, then retire. A new miss starts again.
- Reading, listening, typing and speaking are tracked separately; weaker ones get a bigger share of reviews.
- Listening sentences are chosen near the learner's level, from words they know where possible.
- New words per day adjusts to recent recall and backlog. It is fixed for the day, and can be switched off in settings.
- Progress page: weak spots, each with a button to practise it.

**Limits:** runs in the browser with no AI. Existing progress must keep working. Main app only. No placement test or new course content.

**Approaches considered**
- Simple, testable rules in `js/adapt.js` (chosen): predictable, explainable, works from the first day.
- A full memory model such as FSRS: better word timing, but needs a migration and doesn't address lessons or listening.
- AI-planned sessions: flexible, but only works inside claude.ai.

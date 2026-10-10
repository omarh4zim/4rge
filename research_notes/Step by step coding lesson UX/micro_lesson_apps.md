# Mobile-first micro-lesson patterns: how Duolingo, Mimo, Sololearn, Brilliant and Khan Academy split a lesson into small steps

Research date: 2026-10-10. Source tags used in the findings: **[P]** company-owned page that I fetched and read; **[P-s]** company-owned page I could NOT open (HTTP 403/404/blocked: Khan Academy help-center and community pages, sololearn.com, uxdesign.cc, apkmirror.com, job boards), known only through a search-engine summary of that page, so the wording is second-hand and lower confidence; **[3P]** third-party review, teardown or screenshot gallery; **[C]** community or user post; **[U]** unverified or author-reconstructed. Dates are given where the page showed one; undated items are flagged. Where sources conflict, both sides are listed.

## Key question 1: What is one "screen" or "card" in a lesson, how much text or how many concepts per screen, how many screens per lesson, and how many minutes per lesson?

### Takeaway

In every product a screen is one micro-step: one idea (or one question) and one action. The only published hard caps/budgets I found are Mimo's 140-character exercise introduction, Brilliant's "usually 5-10 minutes" lesson of about 5 interactive problems plus a 3-problem check, Mimo chapters of 10-15 exercises, Khan practice sets of 4-7 questions, and a Duolingo randomized trial implying about 6.7 minutes per lesson (about 15 exercises per lesson per community data).

### Cited Findings

#### Duolingo

- Official wording: lessons are "bite-sized" and take "just a few minutes to complete"; the page gives no exercise count and no minute figure — [Duolingo Method post, undated](https://blog.duolingo.com/duolingo-teaching-method) [P]
- Randomized trial (Ersoy, Experimental Economics 24(3), 2021): "completing 9 Duolingo lessons, which corresponds to approximately 60 minutes of studying" raised test scores by 0.057-0.095 SD. That implies about 6.7 minutes per lesson (my arithmetic; the abstract does not state it, and the lesson format is whatever existed during the study, not necessarily 2026) — [LMU Digital Commons abstract](https://digitalcommons.lmu.edu/econ_fac/69) [3P, peer-reviewed abstract]
- Exercises per lesson: no official figure found. A fan-run data page (last edited 2025-03-27) says "Each Lesson has from 1 to 18 exercises (usually 15)" — [duolingodata.com](https://duolingodata.com/dat/vifen75.html) [C]. A 2021 teardown author finished a lesson "after some 10 or 15 questions" — [Tear Them Down, 2021](https://tearthemdown.substack.com/p/duolingo-gamified-retention) [3P]
- A design-guide page claims "Lessons take 3-5 minutes" and a 15-challenge sequence (3 multiple choice, 4 word bank, 4 typing, 3 mixed, 1 easy closer so the lesson ends on success). It looks like the author's own illustration (mockup CSS, no Duolingo citation), so do not cite it as fact — [Blake Crosley guide](https://blakecrosley.com/guides/design/duolingo) [U]
- Lesson duration varies by content level: a chart caption says "Intro content has the lowest average seconds per lesson, A-level has a slightly higher average, and B-level has the highest" (no values in the text); and "if a learner has 15 minutes a day ... that might be 5 easier sessions ... or 3 harder sessions" — [Duolingo TSLW post, 13 Jun 2024](https://blog.duolingo.com/time-spent-learning-well) [P]
- One screen = one question and one action: "there would be only one action to do on that page" (web app critique, 12 Sep 2021) — [IXD@Pratt](https://ixd.prattsi.org/2021/09/design-critique-duolingo-web-app/) [3P]
- Unit sizing (4 Mar 2026): "mini-units" for intermediate learners (Duolingo Score 60-130) each introduce "just a handful of new words" and use them immediately in Stories, DuoRadio and Video Call; reason given: long units "could feel repetitive and abstract". An image caption mentions eight nodes per mini-unit but the article text does not confirm it — [Duolingo blog](https://blog.duolingo.com/intermediate-mini-units/) [P]

#### Mimo

- Exercise definition: "Every exercise contains a 140-character introduction, a code snippet to interact with, and immediate feedback after every interaction"; lessons are "bite-size lessons that don't take longer than a minute to complete" (press kit, undated) — [Mimo press kit](https://mimo.org/press-kit) [P]
- Chapter size: a Mimo hiring brief asks candidates to write "the 10-15 exercises of the chapter" for a fictional Lua Basics course, inside Mimo's "Course Builder"; undated — [getmimo/CourseEngineerChallenge](https://github.com/getmimo/CourseEngineerChallenge) [P]
- Lesson-time claims differ by era: "a couple of minutes" (Aug 19, 2016, TechCrunch) — [TechCrunch](https://techcrunch.com/?p=1372157) [3P, older]; "bite-sized, 5-minute interactive lessons" (Mimo blog, 8 Jan 2026) — [Mimo blog](https://mimo.org/blog/coding-apps-for-beginners) [P]; "learn coding in just 5 minutes a day" — [Mimo app page](https://mimo.org/mimo-coding-app) [P]; App Store page carries the featured-in headline "Learn to Code in 5 Minutes a Day" — [App Store listing](https://apps.apple.com/us/app/mimo-learn-coding-programming/id1133960732) [P]
- Scale of content: a localized App Store listing advertises 2,600+ bite-size exercises for Python and 13,000+ for web development (promotional, may be stale) — [App Store DK listing](https://apps.apple.com/dk/app/mimo-learn-programming/id1133960732?l=da) [P-s]
- Lesson screens in a screenshot gallery (undated) open with "instructional text" and then either a multiple-choice question or an editor; each has one primary button — [ScreensDesign Mimo](https://screensdesign.com/apps/mimo-learn-codingprogramming/) [3P]

#### Sololearn

- Official explainer: each course runs on one loop that starts with "a lesson that introduces a single concept in plain language, in a few short screens rather than a lecture" — [How Sololearn teaches](https://www.sololearn.com/en/how-sololearn-teaches) [P-s]
- App Store copy: "bite-sized, engaging format", "4 Career Tracks & 20+ Full Courses", "thousands of coding lessons and hands-on coding exercises"; no minutes stated — [App Store listing](https://apps.apple.com/us/app/sololearn-learn-to-code/id1210079064) [P]
- Release-note text (paraphrased from a search summary, not verbatim) describes short lessons meant to take only a few minutes each, with hands-on exercises after theory — [APKMirror 4.40.0 notes](https://www.apkmirror.com/?p=4496954) [P-s]
- No official count of screens per lesson or minutes per lesson found.

#### Brilliant

- Official help (educators): each lesson is "usually 5-10 minutes"; a lesson is "a short sequence of interactive problems and a Skills Check (practice problems) at the end"; the Solving Equations example is about 5 interactive problems plus a 3-problem skills check; a level bundles about 6 lessons plus a 10-15 problem review (13 levels in that course) — [How Brilliant fits into a math lesson](https://brilliant.org/help/schools-and-educators/how-brilliant-fits-into-a-math-lesson/) [P]
- Same help center: "Use a 5-10 minute Brilliant lesson as a warmup or hook"; "level reviews (10-15 problems, no hints)" — [Core curriculum or supplement?](https://brilliant.org/help/schools-and-educators/is-brilliant-a-core-curriculum-or-a-supplement/) [P]
- Brilliant says each lesson "focuses on a single concept" and starts with "the simplest version of an idea" to limit cognitive load — [Brilliant About](https://brilliant.org/about/) [P]
- Conflicting third-party figures (review updated 29 Sep 2026): "15-30 minute lesson" in one section and "5-15 minute lesson format" in another, "10-25 problems per" lesson, and a concept intro of "usually 2-4 sentences" plus an illustration or animation. This contradicts Brilliant's own 5-10 minutes and about 5 problems; treat the 2-4 sentence figure as unverified — [SkillScouter](https://skillscouter.com/brilliant-review-math-science-coding/) [3P]

#### Khan Academy

- Question counts (help center, as summarized by search; direct fetch returned 403): practice exercises are 4-7 questions; quizzes a minimum of 5; unit tests a minimum of 9; course challenges 30; Mastery Challenges 6 questions reviewing 3 skills (math only) — [What are Mastery Challenges?](https://support.khanacademy.org/hc/en-us/articles/360037494231-What-are-Mastery-Challenges), [Mastery Challenges in course mastery](https://support.khanacademy.org/hc/en-us/articles/360037127892-What-are-Mastery-Challenges-in-course-mastery) [P-s]
- 2026 "reimagined" learner experience: "Daily or weekly Missions break work into smaller, manageable steps" (page dated 7 May 2026, updated 15 Jul 2026) — [Khan Academy blog](https://blog.khanacademy.org/meet-the-new-khan-academy-classroom-experience/) [P]

### Inferences

- Step budget that all five support: one concept plus one action per screen. The only published prose cap is Mimo's 140 characters for the intro of a code exercise; Brilliant's 2-4 sentences for a concept screen is third-party only.
- Lesson budget (synthesis): about 8 steps (Brilliant: about 5 problems + 3 check) up to about 15 (Duolingo community figure; Mimo chapter 10-15), taking 5-10 minutes (Brilliant help; Duolingo RCT about 6.7 min). Sub-minute-per-step pacing is implied by Mimo (<= 1 min/exercise) and Brilliant (about 1 min/problem).
- Grouping above the lesson: about 6 lessons plus a 10-15 problem review per level (Brilliant) is the one published ratio.
- Mimo's "under a minute", "couple of minutes" and "5 minutes" probably describe different units (an exercise versus a lesson/session); that is my reading, no source states it.

### Gaps

- No official Duolingo exercise count or minutes per lesson; no official Sololearn minutes or screens per lesson; Brilliant's own page and a 2026 third-party review disagree; Khan question counts come from help-center pages I could only read through search summaries (some of the source posts date from 2018 and the mastery system has changed since).
- Whether Duolingo's lesson length is fixed or shrinks/grows with mistakes is only supported by community statements (see question 3).

## Key question 2: How is explanation interleaved with questions, and which question types are used for code?

### Takeaway

None of the five uses a long "read" phase followed by a quiz: each makes a very short explanation immediately followed by an interaction (Brilliant concept card then problem; Mimo intro then snippet; Sololearn a few short screens then write/run; Duolingo question-first with explanations pushed to hints and a per-unit Guidebook). Documented code interactions are multiple-choice/tap selection and an in-lesson editor with a snippet bar (Mimo), drag-option-into-slot and fill-in-the-blank quizzes plus output-matched Code Coach problems (Sololearn), and an in-browser editor/drag-and-drop answers (Brilliant); reorder-lines and predict-output are not documented for any of them.

### Cited Findings

#### Duolingo (no code course; included for the step pattern)

- Units start with easier exercises and get harder; early on you recognize a word, later you type it; examples of exercise prompts: "Translate the word", "Tap what you hear", "Speak the correct response", "Draw the missing stroke" (character-reading lessons) (post dated 2 Dec 2024) — [Duolingo 101](https://blog.duolingo.com/duolingo-101-how-to-learn-a-language-on-duolingo/) [P]
- Lessons "start with simpler material in easier exercises, then move to harder examples that apply the same skills in new contexts", aiming to help learners "notice patterns first"; help is optional hints and bite-sized explanations — [Duolingo Method post](https://blog.duolingo.com/duolingo-teaching-method) [P]
- When the path launched (post dated 6 May 2022; all learners from 1 Nov 2022) tips moved out of lessons into a per-unit Guidebook opened from the top-right of the unit header — [Duolingo path post](https://blog.duolingo.com/new-duolingo-home-screen-design) [P]
- Adaptive tail: "the exercises at the end of the lesson are replaced with more challenging exercises from higher levels" if you answer everything correctly; Duolingo "measures your performance through a lesson and adapts the difficulty of the last few exercises, in real time" (26 May 2020) — [Adaptive lessons post](https://blog.duolingo.com/keeping-you-at-the-frontier-of-learning-with-adaptive-lessons/) [P]. The Session Generator builds each lesson from a pool of exercises and Birdbrain filters for exercises "at just the right difficulty level for this specific learner" (7 Oct 2020) — [Birdbrain post](https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain/) [P]

#### Mimo

- Pattern per exercise: short introduction (<= 140 characters), then "a code snippet to interact with", then feedback after every interaction — [Mimo press kit](https://mimo.org/press-kit) [P]; same description in 2016 ("brief introduction, then a code snippet you interact with"; the article does not say whether you tap or type) — [TechCrunch, 19 Aug 2016](https://techcrunch.com/?p=1372157) [3P, older]
- "You write real code from your first lesson"; "Every exercise, challenge, and project is interactive"; code is checked as you write and AI explains errors. The page does not say which input methods (tap, type) are used — [Mimo AI learning page](https://mimo.org/learn-to-code-and-build-apps-with-ai) [P]
- Screen types seen in a screenshot gallery (undated; alt-text summaries): multiple-choice questions with option cards and a Submit button that is disabled until a choice is made (e.g. which HTML tag creates a paragraph); a code editor (index.html) with a bottom snippet button that inserts HTML; quiz screens with image cards. Fill-in-the-blank and reorder types are not described there — [ScreensDesign Mimo](https://screensdesign.com/apps/mimo-learn-codingprogramming/) [3P]
- Sections end with a larger applied task (a five-lesson HTML section ended with building a simple blog) (2022-era review) — [iPhone Life review](https://iphonelife.com/content/learn-to-build-apps-websites-games-mimo-learn-to-code-app) [3P, via search summary]
- I found no first-party text confirming a "tap code tokens into place" puzzle in Mimo.

#### Sololearn

- Loop (official explainer, second-hand): a lesson introduces one concept "in a few short screens", then learners write and run code in the built-in editor with no setup; exercises "check your answer on the spot and show what went wrong"; Code Coach practice problems "make you apply what you just learned to something new" — [How Sololearn teaches](https://www.sololearn.com/en/how-sololearn-teaches) [P-s]
- Code Coach challenges are run against several console inputs and must match the expected output exactly (user explanation); user replies say they exist only in the app — [Sololearn Discuss: What is coach code](https://www.sololearn.com/en/Discuss/3357714/what-is-coach-code-in-sololearn-), [Discuss: Code Coach Challenges](https://www.sololearn.com/discuss/2175668/code-coach-challenges) [C, via search summary]
- Quiz formats visible in user-posted copies of Sololearn quiz prompts (older posts, roughly 2016-2017 thread IDs): "Drag and drop from the options below to ..." (code with empty slots plus an option bank) and "Fill in the blanks to ..." — [Discuss 499634](https://www.sololearn.com/en/Discuss/499634/drag-and-drop-from-the-options-below-to-create-an-object-of-the-a-class-in-the-b-class-and-call-its-test-method-public-a-), [Discuss 507786](https://www.sololearn.com/en/Discuss/507786/drag-and-drop-from-the-options-below-to-define-the-set-and-get-methods-class-a-private-int-x-public), [Discuss 95370](https://www.sololearn.com/en/discuss/95370/fill-in-the-blanks-to-check-whether-the-two-objects-of-type-a-are-semantically-equal) [C]. No post describes a reorder-lines type.

#### Brilliant

- Official description: lessons start "with visuals and hands-on manipulation, then concrete computation"; each interactive problem gives instant custom feedback; learners attempt a problem before the procedure is taught ("we pretest on the material"); every lesson has practice sets meant to "feel like low-stakes quizzes" with hints and visual aids removed, mixing problems from different concepts — [Brilliant About](https://brilliant.org/about/) [P]
- Interaction vocabulary from the help center: "the math keyboard and drag-and-drop answers" and "how to start a problem over" — [Brilliant Product Features](https://brilliant.org/help/features/) [P]
- Coding courses: "Write and run code yourself to learn CS foundations", with the tutor Koji on a "shared interactive canvas (math) or coding environment (CS)" — [brilliant.org](https://brilliant.org/) [P]. A 2026 third-party review says Python courses use an in-browser editor and calls the coding content "less comprehensive" than Udemy or Codecademy — [SkillScouter](https://skillscouter.com/brilliant-review-math-science-coding/) [3P]
- Screen sequence in a screenshot gallery (undated): concept screen (illustration + definition card + "Continue"); multiple choice with "Submit"; numeric entry with an on-screen keypad and "Check"; custom math keyboard for algebra — [ScreensDesign Brilliant](https://screensdesign.com/apps/brilliant-learn-by-doing/) [3P]
- A Brilliant design job posting describes the lesson experience as a "layout engine" for modules supporting "progressive discovery", interactivity, branching paths, hints and feedback, and mentions designing how someone "drags code blocks" on a phone — [startup.jobs posting](https://startup.jobs/product-designer-learning-interactives-brilliant-7030630) [P-s]
- Brilliant's VP of Design (Peter Cho) says the earlier library of reusable interaction modules (guided tours, slideline cross-fade, reveal-on-demand labels) was limited, and that Brilliant asks learners to engage at every step (date not retrieved) — [UX Collective essay](https://uxdesign.cc/the-key-to-learning-math-and-science-online-is-interactive-play-6ea68ce167fe) [P-s]

#### Khan Academy

- Two help channels: hints while answering, rationales after submitting; viewing every hint yields a worked example; hints are usually per step; advice is to "give it a try first" if the problem is familiar (post 10 Dec 2020, updated 21 Nov 2024) — [Khan Academy blog](https://blog.khanacademy.org/?p=963) [P]
- Math quizzes got a "Skip" button beside Check (bottom right) that marks the question incorrect and shows a step-by-step guide; rationale given: hints were hard to reach and it was confusing how hints affected the score (date not retrieved) — [Khan community post "Math Hints"](https://support.khanacademy.org/hc/en-us/community/posts/25902384686861-Math-Hints) [P-s]
- Reimagined experience (2026): learners "work through exercises, videos, or articles and get immediate feedback"; when stuck they can use "hints, worked examples, and related resources" — [Khan Academy blog](https://blog.khanacademy.org/meet-the-new-khan-academy-classroom-experience/) [P]

### Inferences

- Copyable code step types with evidence: (a) single-choice selection about a snippet (Mimo, Brilliant), (b) drag/tap an option into a slot in a code block (Sololearn quizzes; Brilliant job posting), (c) typed fill-in-the-blank (Sololearn), (d) write/run in an editor with immediate automatic checking and a snippet-insert bar to avoid mobile typing (Mimo), (e) harder output-matched practice problems kept separate from lessons (Sololearn Code Coach).
- Common structure: teach just enough in one short card, then ask; keep "reference" explanations out of the main flow (Duolingo Guidebook; Brilliant "Explanation" screen after a miss, see question 3); put a hint-free check at the end (Brilliant Skills Check/level review).
- Pretest-then-teach (Brilliant) is the one pattern here that reverses "explain then ask"; Brilliant presents it as its own tested approach.

### Gaps

- Mimo and Sololearn do not publish a current inventory of exercise types; Sololearn's current (2024-2026) quiz formats could not be verified; "reorder the lines" and "predict the output" are not documented for any of the five (absence of evidence, not evidence of absence).
- Duolingo's Math/Music exercise types (closest to formula/notation entry) were not researched.

## Key question 3: Progress indicators, wrong-answer handling, and end-of-lesson behaviour

### Takeaway

A top-of-screen progress bar is the evidenced indicator (Duolingo, Mimo; Sololearn redesigned its bar); I found no "3/8" counter or step dots in any of the five. Wrong answers are handled with correct-answer feedback plus either retry without penalty (Brilliant), Try Again/Skip (Mimo), a mistakes review at the end (Duolingo), or lives/hearts (Duolingo, Sololearn, Mimo per users); lessons end with a summary card, a streak/daily-goal screen and a single Continue button.

### Cited Findings

#### Progress indicators

- Duolingo web: "the progress bar on the top of the page shows our status currently"; no precise percentage but "good enough" (12 Sep 2021) — [IXD@Pratt](https://ixd.prattsi.org/2021/09/design-critique-duolingo-web-app/) [3P]. A 2021 teardown says the top bar lets users judge whether they have time to finish — [Tear Them Down](https://tearthemdown.substack.com/p/duolingo-gamified-retention) [3P]
- Older mechanic (2010s academic paper, summarized): a wrong answer does not advance the bar and the question is repeated at the end until the bar completes; a fan wiki says extra exercises are added per mistake. I could not open either source (the paper's PDF returned 404 to my fetcher), and current behaviour is unconfirmed — [bibliotekanauki.pl paper](https://bibliotekanauki.pl/articles/955347.pdf) [3P, older, via search summary]; [Duolingo wiki](https://duolingo.fandom.com/wiki/File:Basics1_Lesson.png) [C, older]
- Mimo: lesson screens show a progress bar at the top and the completion screen shows a top progress indicator (undated gallery) — [ScreensDesign Mimo](https://screensdesign.com/apps/mimo-learn-codingprogramming/) [3P]
- Brilliant: gallery shows a progress bar on lesson intro screens; it does not describe indicators on each problem screen (undated) — [ScreensDesign Brilliant](https://screensdesign.com/apps/brilliant-learn-by-doing/) [3P]
- Sololearn: app version 4.14.0 "redesigned the lesson progress bar and removed some parts to make the interface cleaner" (undated, old version; builds were at 4.85 later) — [APKMirror 4.14.0](https://www.apkmirror.com/apk/sololearn/sololearn-learn-to-code-for-free/sololearn-learn-to-code-for-free-4-14-0-release/) [P-s]
- Khan Academy 2026: "Progress indicators, completion moments, Gems, confetti, and classroom rewards show students that their effort is adding up" (15 Jun 2026) — [Khan Academy blog](https://blog.khanacademy.org/built-in-the-open-how-pilot-districts-shaped-the-reimagined-khan-academy/) [P]

#### Wrong-answer handling

- Duolingo, hearts era (2 Dec 2024): "You'll lose a heart if you get an exercise wrong"; after five mistakes "you'll need to complete a practice lesson to earn one back" — [Duolingo 101](https://blog.duolingo.com/duolingo-101-how-to-learn-a-language-on-duolingo/) [P]
- Duolingo, Energy (3 Jul 2025): the old system's 1 heart per mistake for free learners "was not the most effective way to support learning" and beginners were "2X more likely to run out of hearts mid-lesson"; under Energy "Each lesson uses a little bit of energy", "You earn energy when you get multiple answers in a row right", and "Reviewing your mistakes at the end of a lesson doesn't use energy" — [Duolingo Energy post](https://blog.duolingo.com/duolingo-energy/) [P]. A search summary of the same page claimed a mistake costs one energy and a full bar is 25 units; the fetched text did not confirm that, so treat it as unverified. Rollout was described as limited in mid-2025 and I could not confirm the 2026 state.
- Duolingo mistake review: the Practice tab (18 Feb 2026) offers "Review previous mistakes, so they won't trip you up next time" and a screen reading "You'll review 10 mistakes in this practice set" — [Duolingo Practice Hub post](https://blog.duolingo.com/guide-to-duolingo-practice-hub/) [P]
- Brilliant: wrong answers lead to a prompt to "try again, rather than getting docked points" — [Brilliant help](https://brilliant.org/help/schools-and-educators/is-brilliant-a-core-curriculum-or-a-supplement/) [P]; in the gallery an incorrect answer shows a panel with an "Explanation" button plus "Continue", and the explanation screen has "Back to problem" and "Continue" (undated) — [ScreensDesign Brilliant](https://screensdesign.com/apps/brilliant-learn-by-doing/) [3P]; a 2026 review says a hint "nudges you toward the right reasoning without giving away the answer" — [SkillScouter](https://skillscouter.com/brilliant-review-math-science-coding/) [3P]; level reviews have no hints — [Brilliant help](https://brilliant.org/help/schools-and-educators/is-brilliant-a-core-curriculum-or-a-supplement/) [P]; the Koji tutor "asks instead of tells" and its help is meant to fade over time — [Brilliant About](https://brilliant.org/about/) [P]
- Mimo: a feedback modal reading "Almost there" with Try Again and Skip buttons (undated gallery) — [ScreensDesign Mimo](https://screensdesign.com/apps/mimo-learn-codingprogramming/) [3P]; a flag button in the upper right of an exercise reports content mistakes — [Mimo support](https://support.mimo.org/hc/en-us/articles/115004854694-How-can-I-report-a-mistake-in-an-exercise) [P-s]. Hearts: official App Store text does not mention them; users report five hearts that refill in about 3-4 hours (2020 and 2024 reviews differ) — [App Store reviews](https://apps.apple.com/us/app/mimo-learn-coding-programming/id1133960732) [C]
- Sololearn: answers are checked on the spot and "show what went wrong"; free plan has 5 Hearts, a wrong quiz answer costs one, each refills after 5 hours; older forum posts mention 3 hearts and 4-hour refills — [How Sololearn teaches](https://www.sololearn.com/en/how-sololearn-teaches) [P-s]
- Khan Academy: levels are Not started / Attempted (<70% correct on an exercise) / Familiar (70-99%) / Proficient (100%) / Mastered (Proficient plus correct answers on a mixed-skill assessment); 100 points per skill (Familiar 50, Proficient 80); a Proficient student who misses questions on the skill falls back to Familiar — [Mastery levels article](https://support.khanacademy.org/hc/en-us/articles/5548760867853) (surfaced via locale variant https://support.khanacademy.org/hc/tr/articles/5548760867853) [P-s]. A 2018 beta post said getting questions wrong while practicing does not lower points or level and that only quiz and unit-test answers can move a level down (older, may have changed) — [Khan community post, May 2018](https://support.khanacademy.org/hc/en-us/community/posts/115001845151-Update-May-2018-New-Unit-Mastery-beta-testing) [P-s, older]
- Khan Academy Khanmigo (15 Jun 2026): before submitting it "encourages attempts and offers gentle hints"; after a wrong answer it gives more direct help such as walking through the work — [Khan Academy blog](https://blog.khanacademy.org/built-in-the-open-how-pilot-districts-shaped-the-reimagined-khan-academy/) [P]

#### End of lesson

- Mimo (undated gallery): a "Calculating your progress..." loader with a mascot, a summary card with exercise, XP and accuracy metrics plus daily-goal progress and Continue, then a streak screen (flame icon, weekly tracker, share, Continue) — [ScreensDesign Mimo](https://screensdesign.com/apps/mimo-learn-codingprogramming/) [3P]
- Brilliant (undated gallery): a "Review and Reflect" screen precedes "Finish lesson", then summary screens with total XP, then a streak screen; the home dashboard shows a weekly streak tracker and a "Continue" button on the current course card — [ScreensDesign Brilliant](https://screensdesign.com/apps/brilliant-learn-by-doing/) [3P]. A streak day needs "3 problems" solved or a lesson finished — [Brilliant Product Features](https://brilliant.org/help/features/) [P]
- Duolingo (2021 teardown): a "Practice Complete" screen followed by a series of reward screens that the author found hard to exit; finishing a lesson extends the streak — [Tear Them Down](https://tearthemdown.substack.com/p/duolingo-gamified-retention) [3P, 2021]. Duolingo's own posts confirm only the end-of-lesson mistakes review (Energy post above).
- Khan Academy (15 Jun 2026): students call out "the confetti at the end and that it says 'complete'" — [Khan Academy blog](https://blog.khanacademy.org/built-in-the-open-how-pilot-districts-shaped-the-reimagined-khan-academy/) [P]

### Inferences

- A defensible default for a coding lesson: bar fills per completed step (Duolingo/Mimo), one wrong-answer panel that shows the correct answer and a short explanation, retry without penalty (Brilliant) or Skip (Mimo/Khan), then a short end-of-lesson "revisit your misses" set (Duolingo) instead of lives.
- Duolingo's own data point (beginners 2x more likely to run out of hearts mid-lesson) is evidence against hard mid-lesson stops for novices.
- End screen pattern seen in three products: one summary card (steps done, a score-like metric) then streak/goal, then a single Continue that returns to the path. For a no-grades product the XP/accuracy numbers can be swapped for "what you practiced" and "next up".

### Gaps

- No source publishes the exact progress-bar rule (whether wrong answers advance it); no numeric counters or step dots found; Khan's per-question practice UI and Sololearn's current progress bar are undocumented in what I could read.
- Whether Duolingo's Energy system fully replaced hearts as of October 2026 is unconfirmed.

## Key question 4: Navigation model (forward-only Continue vs scrolling, going back, lesson map)

### Takeaway

Lessons are run as a linear Check/Continue sequence with no evidence of free scrolling, and I found no source documenting free back-navigation inside a lesson in any of the five (Brilliant offers "Back to problem" from an explanation screen). The lesson map is a sequential path in Duolingo and Mimo (with limited skipping), levels in Brilliant (redo or reset allowed), and a free-roaming course tree with a dismissible "Up next for you" suggestion plus assignment queues in Khan Academy.

### Cited Findings

- Duolingo path (6 May 2022 post): one path of circles, each circle a level, levels from different skills interspersed, lessons grouped into smaller units; practice is built into the path; learners can tap a completed (gold) level to revisit its content — [Duolingo path post](https://blog.duolingo.com/new-duolingo-home-screen-design) [P]
- Duolingo: a placement test skips units you already know and cannot be undone; "ways to skip ahead, one unit at a time" exist but were not described in the excerpt (2 Dec 2024) — [Duolingo 101](https://blog.duolingo.com/duolingo-101-how-to-learn-a-language-on-duolingo/) [P]; tapping the unit label opens earlier sections and a floating arrow jumps back to the current spot — [Duolingo review guide](https://blog.duolingo.com/how-to-review-lessons-on-duolingo/) [P-s]
- Duolingo exit: a 2021 teardown notes users can close a lesson and return later (it does not say whether partial progress is kept); a student heuristic evaluation (undated) complains that leaving a lesson takes 7 screens of decisions — [Tear Them Down](https://tearthemdown.substack.com/p/duolingo-gamified-retention) [3P]; [UTK heuristic evaluation](https://insc589.infosci.utk.edu/khames/duolingo-heuristic-evaluation-assignment) [C, low reliability]
- Mimo: "Currently, skipping lessons within a learning path is not supported"; users who know a topic move through explanations and exercises faster; completed lessons can be redone any time; progress cannot be reset; paths can be switched from the Learn tab; the Practice tab can be filtered by path — [Can I skip lessons?](https://support.mimo.org/hc/en-us/articles/25955722956050-Can-I-skip-lessons-in-the-Mimo-App), [Reset progress](https://support.mimo.org/hc/en-us/articles/360017480419-Can-I-reset-my-progress-in-Mimo), [Practice tab filters](https://support.mimo.org/hc/en-us/articles/28643713710482-Customizing-the-lessons-in-the-Practice-tab) [P-s]
- Brilliant: a single lesson can be redone from the course page; on web you can reset a level, which wipes that level and every later one; learners can go back to a prerequisite without repeating everything before it — [Brilliant Product Features](https://brilliant.org/help/features/) [P], [Can I reset course progress?](https://brilliant.org/help/using-brilliant/can-i-reset-course-progress/) [P-s]. Brilliant says its leveling UI "intentionally displays a more reductive view of concept connections and prerequisites than the underlying reality" and that review sets mixing earlier lessons are rolling out course by course — [Brilliant About](https://brilliant.org/about/) [P]. Learning Paths are "guided course sequences" with practice checkpoints — [Brilliant Product Features](https://brilliant.org/help/features/) [P]
- Khan Academy (support-forum answer from a Khan representative, date not retrieved): the "Up next for you" section is a personalized recommendation the system provides automatically; learners can ignore it and work on any content — [Khan community post "Unit order Math"](https://support.khanacademy.org/hc/tr/community/posts/4408071374605-Unit-order-Math) [P-s]
- Khan Academy 2026: the Learner Queue shows "a more focused path through what comes next" instead of a plain list; Missions are Daily (due today or tomorrow plus overdue), Weekly (later this week and next week) and Unit (teacher-assigned, replacing Unit and Course Mastery Goals); core practice features remain — [Meet the new classroom experience](https://blog.khanacademy.org/meet-the-new-khan-academy-classroom-experience/) [P]; [What's changing for students?](https://support.khanacademy.org/hc/articles/46056261189773) [P-s]
- Sololearn: no first-party description of navigation found (see gaps).

### Inferences

- Pattern: strict forward progression inside a lesson, with flexibility pushed to the map level (redo, review, skip-via-test, filter) rather than inside the lesson. Mimo's and Duolingo's maps lock in sequence; Khan is the open-map outlier and compensates with a single recommended "next" item.
- A lesson stepper (not a scroll) with a persistent primary action is consistent with every screen description above; a "Back" affordance is the part not evidenced here and is a product decision.

### Gaps

- No source states whether any of the five lets you step back to a previous question inside a lesson, or whether partial lesson progress is saved on exit; Sololearn's navigation model is undocumented in what I could read.

## Key question 5: What do these products do on a wide desktop screen versus a phone?

### Takeaway

There is almost no first-party documentation of wide-screen lesson layouts; the evidence is that Duolingo's web lesson keeps a one-action-per-page flow with Check/Continue on the right, Mimo positions web as a complement for "real-life" computer use, and Brilliant's web differs mainly in management features. I could not establish column widths, multi-column layouts or breakpoints for any of them.

### Cited Findings

- Mimo web launched in open beta on 2 Sep 2022: the phone app suits learning on the go, the web version targets computer use with a more "real-life" experience, and the two are "designed to complement each other"; the post covers the web-development path (JavaScript, CSS, HTML, intro to backend) but does not describe the web layout; "over 17 million learners" — [Mimo blog](https://mimo.org/blog/mimo-web-learn-web-development) [P]. Mimo now says progress syncs across phone and desktop — [Mimo AI learning page](https://mimo.org/learn-to-code-and-build-apps-with-ai) [P]
- Duolingo web (12 Sep 2021 critique): progress bar on top; "the 'Check' and 'Continue' buttons both are placed on the right side"; only one action per page; feedback comes from animation, page transitions and sound — [IXD@Pratt](https://ixd.prattsi.org/2021/09/design-critique-duolingo-web-app/) [3P]
- Brilliant: resetting a level is a web-only feature; a 2026 review calls the mobile apps "as good as desktop" and describes no desktop-specific differences — [Brilliant Product Features](https://brilliant.org/help/features/) [P]; [SkillScouter](https://skillscouter.com/brilliant-review-math-science-coding/) [3P]. Koji works on a shared interactive canvas (math) or coding environment (CS) — [brilliant.org](https://brilliant.org/) [P]
- Khan Academy: the Skip button sits next to Check at the bottom right; one community report says Check is blue bottom-right on some pages and bottom-left on others (a warning about inconsistent action placement) — [Math Hints](https://support.khanacademy.org/hc/en-us/community/posts/25902384686861-Math-Hints) [P-s]; [Site navigation issues](https://support.khanacademy.org/hc/da/community/posts/38172471771405-Site-navigation-issues) [C, via search summary]

### Inferences

- The consistent signal is that the interaction model (one step, one primary action, persistent Check/Continue position) does not change on desktop; only surrounding chrome (map, dashboard, management) differs. This is an inference from sparse evidence, not a documented rule.
- Because no layout numbers are published, the team would need to inspect the live products (DevTools: container max-width, breakpoints, whether the action bar is fixed) to get concrete measurements.

### Gaps

- No documented desktop column width, split-pane layout (lesson text vs editor/preview), or breakpoint for Duolingo, Brilliant, Mimo web, Sololearn or Khan Academy was found; Mimo's web lesson page (mimo.org/web/track/211/...) returned HTTP 500 when I tried to read it.
- Sololearn has no web-versus-phone description in what I could read.

## Key question 6: Published design or research rationale, and data on completion or engagement

### Takeaway

Duolingo publishes the most direct evidence: its test of shorter lessons lowered total learning time, and completed-lesson count was the strongest predictor of learning gains; it also began replacing hearts with Energy because beginners ran out of hearts mid-lesson. Brilliant publishes a learning-science stance (single concept, simplest version first, pretesting, interleaving) without outcome data, and Khan Academy publishes dose-response efficacy (30+ minutes per week) and a 2026 district pilot; no product published per-lesson completion rates.

### Cited Findings

#### Duolingo

- Shorter lessons test: "We tried out making lessons shorter in the hopes that learners might be motivated to do more lessons, and TSLW would go up. Overall, this wasn't the case, and ultimately the shorter sessions hurt TSLW." Adding content that lengthens the path "always had a positive impact on TSLW"; target is more learners spending "at least 15 minutes/day"; an independent Northern Arizona University / East Carolina University study found "the number of completed lessons was the strongest predictor of learning gains"; Duolingo lets learners pick a quick Ramp Up Challenge so a short session beats missing a day; TSLW is roughly minutes on path + 0.5 x minutes in other lessons; rebalancing XP toward path lessons raised minutes per day by about +1.1M (partial) and +1.8M (full) per the post (units as summarized) (13 Jun 2024, Rachel Salvador) — [Duolingo TSLW post](https://blog.duolingo.com/time-spent-learning-well) [P]
- Path redesign rationale (6 May 2022): learners were unsure they were using the app "correctly"; mixing new concepts with review follows spaced repetition ("a strategy firmly supported by learning science research", no citation); the post gives no efficacy data — [Duolingo path post](https://blog.duolingo.com/new-duolingo-home-screen-design) [P]
- Method rationale: difficulty pitched just beyond current ability, spaced bite-sized practice, gamification for habit; draws on CEFR and Common Core; links a whitepaper I could not obtain — [Duolingo Method post](https://blog.duolingo.com/duolingo-teaching-method) [P]
- Hearts to Energy (3 Jul 2025): the company says its data "shows it helps more learners complete lessons" (no figures given) — [Duolingo Energy post](https://blog.duolingo.com/duolingo-energy/) [P]
- Birdbrain personalised "over 20%" of lessons as of Oct 2020 — [Birdbrain post](https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain/) [P, older]
- Randomized trial: 9 lessons (about 60 minutes) raised test scores by 0.057-0.095 SD (2021) — [LMU Digital Commons](https://digitalcommons.lmu.edu/econ_fac/69) [3P, peer-reviewed abstract]

#### Brilliant

- Own learning-science claims (no independent evidence given): one concept per lesson, simplest version first, instant feedback, pretesting, retrieval, spacing, interleaving, tutor that "asks instead of tells", and "avoid packing too many game incentives"; feedback sounds and haptics are part of the design — [Brilliant About](https://brilliant.org/about/) [P]; methods list "Active problem solving, visual models, feedback, tutoring, retrieval, spacing, and interleaving" — [Brilliant llms.txt](https://brilliant.org/llms.txt) [P]
- Design leadership view: asks learners to engage at every step; earlier reusable interaction modules were too limiting (date not retrieved) — [UX Collective essay](https://uxdesign.cc/the-key-to-learning-math-and-science-online-is-interactive-play-6ea68ce167fe) [P-s]
- No completion or efficacy numbers found; marketing claims only ("10 million+" learners) — [brilliant.org](https://brilliant.org/) [P]

#### Mimo

- Mimo press positioning: "simple design and succinct explanations" (Washington Post quote); personalised curriculum; no completion or efficacy data; "over 17 million learners" started with Mimo (Sep 2022) — [Mimo press kit](https://mimo.org/press-kit) [P]; [Mimo blog](https://mimo.org/blog/mimo-web-learn-web-development) [P]

#### Sololearn

- No design or research rationale, and no completion or engagement data, found; hearts appear on the free plan with no stated rationale — [How Sololearn teaches](https://www.sololearn.com/en/how-sololearn-teaches) [P-s]

#### Khan Academy

- Efficacy (post 6 Dec 2024, updated 20 Mar 2025): about 350K students in grades 3-8 (2022-23); 30+ minutes per week (18+ hours per school year) went with about 20% greater-than-expected learning gains (effect size .36) but only about 9% (about 33K) reached it; 9-18 hours per year (15%, about 55K) went with about 7%; each extra skill brought to proficient/mastered is associated with about 0.5 percentage points of gains, and the roughly 4% (9.5K) who added 60+ skills saw about 30 pp. The design is observational (the fetched page does not call it a trial) — [Khan Academy efficacy results](https://blog.khanacademy.org/?p=18194) [P]
- 2025-26 pilot (post 15 Jun 2026): about 5,100 students in five U.S. districts; "district students reached recommended practice levels about six times as often as independent learners" — [Khan Academy blog](https://blog.khanacademy.org/built-in-the-open-how-pilot-districts-shaped-the-reimagined-khan-academy/) [P]
- Redesign rationale (dated 8 Oct 2025 / 7 Jan 2026 on the page): the reimagined version "makes practice feel like play, with motivations and celebrations along the way"; students found the old platform sometimes "a bore" and sometimes "overwhelming"; it should be "easier for students to understand exactly what work they need to do next" — [Khan Academy district post](https://blog.khanacademy.org/?p=20367) [P]
- "Skip" for math quizzes was added because hints were hard to reach and confusing for scoring — [Math Hints](https://support.khanacademy.org/hc/en-us/community/posts/25902384686861-Math-Hints) [P-s]

### Inferences

- Do not shorten lessons to raise completion if total practice time is the outcome: Duolingo's test shows shorter sessions reduced total learning time, while adding path content increased it. Keep each step small and let the learner stack more of them.
- "Completed lessons" is Duolingo's leading indicator and the independent study's best predictor, so lesson-completion and step-completion are sensible instrumentation targets for a new product; the doses cited (about 60 minutes in Duolingo's trial, 30 minutes per week for Khan) support planning around roughly 6-10 short lessons per week of habit.
- The fixes on the wrong-answer side (Duolingo Energy, Khan Skip) both responded to learners getting stuck or locked out mid-flow; that supports retry-without-penalty plus an explicit escape hatch.

### Gaps

- No product published lesson-level completion or drop-off rates; Duolingo's TSLW chart values are not in the page text; Duolingo's whitepaper was not retrieved; Duolingo's claim that path learners scored better on reading and listening (reported by a search summary, link: https://blog.duolingo.com/results-duolingo-efficacy-studies) was not verified; no efficacy research found for Mimo, Sololearn or Brilliant; Khan's efficacy findings are correlational and largely produced by Khan or affiliated researchers.

# Step-by-step coding lesson UX: how Codecademy, Boot.dev, freeCodeCamp, DataCamp, Educative, Hyperskill/JetBrains Academy and Exercism structure a beginner lesson (state as of 2026-10-10)

> **Conventions.** Research date 2026-10-10. Sources are text only (official docs, authoring standards, help centers, blogs, public lesson pages, and the open-source code of freeCodeCamp and Exercism). I did not see logged-in lesson screens or screenshots, so pane positions and sizes are reported only where a source states them.
> Tags: **[2026] / [2025]** = content dated or last updated that year. **[OLDER yyyy]** = describes an older version. **[CODE]** = read from public source on branch `main` on 2026-10-10. **[COMPUTED]** = counted by me from public repo files (words = regex `\b[\w'’-]+\b` over the description/interactive section with fenced code blocks removed; inline code and markdown syntax are included). **[AUTHOR-DOC]** = public authoring/instructor guidance (states intent; not proof every live lesson complies). **[SEARCH-SUMMARY]** = fact seen only in a web-search result summary, page not fetched or blocked (lower confidence). **[PARAPHRASE]** = the fetch tool paraphrased or estimated instead of quoting (exact wording/number unverified); text in quotation marks without this tag was quoted by the fetch tool or read directly from code.
> help.codecademy.com, support.hyperskill.org and support.datacamp.com return 403 to the fetch tool, so those articles were read through the same-ID public Zendesk JSON endpoint (`/api/v2/help_center/en-us/articles/<id>.json`); the canonical article URL is cited.

## 1. What is the unit of a lesson, how many concepts does it carry, and how long is the instruction text (words, minutes)?

### Takeaway

Units come in two sizes. Micro-units ask for one small edit per screen (freeCodeCamp workshop step: median ~37-40 prose words, 42 and 66 steps in the two long workshops sampled; Codecademy checkpoint: "one task" inside an exercise whose narrative is "shorter than 250 words"; DataCamp exercise: at most four short instructions after a 3-4 minute video). Reading-page units attach a check to a ~200-850 word page (Boot.dev ~210-250 words, Educative <=10-15 min read, Hyperskill theory ~8 min read, freeCodeCamp "Theory" lesson 254-841 words plus 3 questions). Only Codecademy and DataCamp publish numeric authoring caps; no platform publishes a literal "one concept per unit" rule.

### Cited Findings

#### Codecademy

- A lesson is "a series of ordered exercises"; "The target of 6 exercises per lesson is recommended, but up to 10 exercises is within reason"; ~57% of lessons had 6-10 exercises "as of January 2022"; "each exercise will take between 3-5 minutes to complete" (so ~18-30 min for 6 exercises, my arithmetic); a lesson "should start with an introduction and end with a review"; exercises are "scaffolded so as to slowly increase in complexity". — [Codecademy Lesson Standards](https://curriculum-documentation.codecademy.com/lessons/lesson-standards/) [AUTHOR-DOC]
- Exercise narrative: "When possible, the narrative length should be shorter than 250 words"; "Strive for concision!"; "Exercises may have zero or more checkpoints"; "Each checkpoint accomplishes one task" (early example: declare a variable and assign it; later: several variables or function calls); checkpoint instructions give the rationale and must not give the exact solution code. — [Codecademy Exercise Standards](https://curriculum-documentation.codecademy.com/exercises/exercise-standards/) [AUTHOR-DOC]
- Two exercise modes: checkpoint-based (tests check the code) and instruction-based (a single instruction, for open-ended or non-testable work; learners can advance without passing tests). — [Codecademy Exercise Standards](https://curriculum-documentation.codecademy.com/exercises/exercise-standards/) [AUTHOR-DOC]
- The Exercise Standards page contains no explicit "one concept per exercise" or cognitive-load rule; the closest rule is one task per checkpoint. — [Codecademy Exercise Standards](https://curriculum-documentation.codecademy.com/exercises/exercise-standards/)
- Third-party analysis (2025) says Codecademy breaks courses into chapters, lessons and tasks and that most modules take under 10 minutes. — [UX Collective](https://uxdesign.cc/how-codecademy-uses-gamification-to-teach-50-million-users-f12028f38c2d) [SEARCH-SUMMARY; page returned 403]

#### Boot.dev

- Sample reading lesson "Boots" (Learn Python, CH2 Variables, lesson 14): intro ~30 words, a five-bullet list ~110 words, an "Assignment" ~70 words with a three-step numbered list (~210 words total). — [Boot.dev lesson "Boots"](https://www.boot.dev/lessons/e4fac74c-9d67-41ad-a85c-c579cb3ad76f) [PARAPHRASE: word counts are the fetch tool's estimates]
- Sample setup lesson "Welcome to BookBot" (CH1 Setup, lesson 1) is ~250 words. — [Boot.dev lesson "Welcome to BookBot"](https://www.boot.dev/lessons/6120f97b-117f-4a84-94d6-a3436f21f1a4) [PARAPHRASE]
- Two coding-lesson types: "Console output lessons" (1 file of code; output must match exactly; debug prints fail submission) and "Unit-test lessons" (2 files, `main` and `main_test`; return values must match; console output ignored). — [Boot.dev lesson on lesson types](https://www.boot.dev/lessons/3968faa9-bd13-453e-a13e-a135c57e730f)
- The page chrome of the sample lesson shows numbered lesson lists of 15-16 entries (e.g. "1: Introduction" ... "15: Quiz" under "CH2: Variables"), i.e. a chapter of ~15 small lessons that ends in a quiz in that sample. — [Boot.dev lesson "Boots"](https://www.boot.dev/lessons/e4fac74c-9d67-41ad-a85c-c579cb3ad76f) [PARAPHRASE; the two lists are ambiguous in the fetch output]
- [2026] "Multiple-choice lessons can now contain an entire quiz instead of using the same lesson explanation in a series." — [Boot.dev Beat, July 2026](https://www.boot.dev/blog/news/bootdev-beat-2026-07)

#### freeCodeCamp

- The workshop block `workshop-cat-photo-app` ("Learn HTML by building a Cat Photo App") contains 42 step files (`step-1` ... `step-42`). Step 1's full instruction text: "In this workshop, you will continue working with basic HTML elements like headings, paragraphs, and lists by building a cat photo app. Begin the workshop by adding an `h1` element with the text of `CatPhotoApp`." — [step list](https://github.com/freeCodeCamp/freeCodeCamp/tree/main/curriculum/challenges/english/blocks/workshop-cat-photo-app), [step 1 file](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/curriculum/challenges/english/blocks/workshop-cat-photo-app/5dc174fcf86c76b9248c6eb2.md) [CODE]
- [COMPUTED] Instruction prose per step in that block: min 8, median 37, mean 42, max 110 words (step 6, which teaches nesting/indentation with a code example). Automated tests per step: median 5 (range 2-9), each with a learner-facing failure message (median ~83 words of failure messages per step). Seed code grows from ~9 non-empty lines (step 1) to ~50 (step 42; count includes fence and marker lines). — [workshop-cat-photo-app](https://github.com/freeCodeCamp/freeCodeCamp/tree/main/curriculum/challenges/english/blocks/workshop-cat-photo-app)
- [COMPUTED] Other workshops: `workshop-balance-sheet` 66 steps, prose median 40 / mean 41.2 / max 98 words, tests per step median 3 (1-11) — [dir](https://github.com/freeCodeCamp/freeCodeCamp/tree/main/curriculum/challenges/english/blocks/workshop-balance-sheet); `workshop-bill-splitter` (JavaScript, challengeType 20) 8 steps, median 75 / max 110 words — [dir](https://github.com/freeCodeCamp/freeCodeCamp/tree/main/curriculum/challenges/english/blocks/workshop-bill-splitter); `workshop-accessible-audio-controller` 7 steps, median 43 / max 104 words — [dir](https://github.com/freeCodeCamp/freeCodeCamp/tree/main/curriculum/challenges/english/blocks/workshop-accessible-audio-controller).
- Step file anatomy: frontmatter (`id`, `title: Step N`, `challengeType`, `dashedName`, optional `demoType`), `# --description--`, `# --hints--` (each hint is a failing-test message followed by a JS assertion over the learner's source text or rendered DOM), `# --seed--` with `--fcc-editable-region--` markers around the lines to edit. — [step 1 file](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/curriculum/challenges/english/blocks/workshop-cat-photo-app/5dc174fcf86c76b9248c6eb2.md) [CODE]
- Block types are shown to learners as Theory, Workshop, Lab, Review, Quiz (`learn.block-type.lecture` => "Theory"). — [translations.json](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/i18n/locales/english/translations.json) [CODE]
- [COMPUTED] "Theory" lessons (repo name `lecture`, challengeType 19), non-random sample of 9 lessons from 4 blocks (limited by the unauthenticated GitHub API rate limit): 254-841 prose words, median 640, mean 603; every lesson ends with 3 multiple-choice questions; some use an `# --interactive--` body with 1-3 embedded runnable `:::interactive_editor` code examples; none has a `videoId`. — [lecture-booleans-and-conditionals](https://github.com/freeCodeCamp/freeCodeCamp/tree/main/curriculum/challenges/english/blocks/lecture-booleans-and-conditionals), [lecture-accessible-media-elements](https://github.com/freeCodeCamp/freeCodeCamp/tree/main/curriculum/challenges/english/blocks/lecture-accessible-media-elements), [lecture-debugging-css](https://github.com/freeCodeCamp/freeCodeCamp/tree/main/curriculum/challenges/english/blocks/lecture-debugging-css), [lecture-introduction-to-common-searching-and-sorting-algorithms](https://github.com/freeCodeCamp/freeCodeCamp/tree/main/curriculum/challenges/english/blocks/lecture-introduction-to-common-searching-and-sorting-algorithms)
- [2025] "Each lesson ends with three comprehension check questions. Each module closes with a review page and a 20-question quiz ... You'll need to get 18 out of 20 correct to pass." — [freeCodeCamp news, Dec 2, 2025 (date as shown to the fetch tool)](https://www.freecodecamp.org/news/freecodecamps-new-responsive-web-design-certification-is-now-live/) [PARAPHRASE for the first sentences; the 18-of-20 sentence was quoted]
- [COMPUTED] A lab (`lab-blog-post-card`, challengeType 25) is ~317 words: "Objective: Fulfill the user stories below and get all the tests to pass to complete the lab", with 9 numbered user stories; a review page (`review-basic-css`, challengeType 31) is ~1,259 words. — [lab](https://github.com/freeCodeCamp/freeCodeCamp/tree/main/curriculum/challenges/english/blocks/lab-blog-post-card), [review](https://github.com/freeCodeCamp/freeCodeCamp/tree/main/curriculum/challenges/english/blocks/review-basic-css)
- [OLDER ~Dec 2024, date conflicting] Path snapshot: "Certified Full Stack Developer": 64 workshops (42 live), 513 lectures (313 live), 83 labs (60 live), 62 review pages (46 live), 66 quizzes (46 live); in that snapshot lectures were "Short videos ... with multiple choice questions". The page text says "announced December 24, 2024" and "Coming in 2025" for the capstone/exam while the URL slug says 2025, so the snapshot date is uncertain. — [freeCodeCamp news](https://www.freecodecamp.org/news/christmas-2025-freecodecamp-curriculum-updates/)

#### DataCamp

- Course = 4 chapters, 12-15 lessons, 44-60 exercises (videos included), meant to cover about the same amount of material as a 4-hour workshop; lesson = one video of 3-4 minutes followed by 2-4 exercises; "A lesson must have a clear learning objective that is laid out in the video and applied in the exercises." — [DataCamp instructor guide: DataCamp courses](https://instructor-support.datacamp.com/en/articles/2360597-datacamp-courses) [AUTHOR-DOC; PARAPHRASE for the structure numbers]. Conflict: other instructor pages describe 3 chapters (chapter 1: 3 lessons, 8-12 exercises; chapters 2-3: 3-4 lessons, 10-16 exercises; video "below 3-4 minutes", script "less than 550 words") — [Tips for a good theoretical course](https://instructor-support.datacamp.com/en/articles/7470809-tips-for-making-a-good-theoretical-course), [Structure of cloud courses](https://instructor-support.datacamp.com/en/articles/10313843-structure-of-cloud-courses) [SEARCH-SUMMARY; not fetched, newer vs older guidance unclear]
- Coding-exercise caps: "No more than four instructions per exercise, of length 30 - 480 characters" (recommended "three instructions of 360 characters in total"); "The context section should be at most 780 characters. Recommended is 540."; "No more than 15 lines of solution code"; sample code uses `____` placeholders and the difficulty "can be adjusted by the number of placeholders". — [DataCamp instructor guide: course coding exercises](http://instructor-support.datacamp.com/en/articles/2375526-course-coding-exercises) [AUTHOR-DOC]
- Exercise parts: title (should "clearly convey the objective of the exercise"), context ("The ideal context contains a learning objective, motivation, and expected outcomes"), instructions placed below the context (short, but still make students think about their approach), hint, sample code (`script.py`/`script.R`), solution, success message ("focuses on insights, not praise"), and SCT feedback. — [DataCamp instructor guide: coding exercise anatomy](http://instructor-support.datacamp.com/en/articles/2347523-coding-exercise-anatomy) [AUTHOR-DOC]
- Separate "Practice" feature: AI-generated workouts, "Each workout usually contains five exercises" (fill-in-the-blank, multiple choice, coding), up to 250 XP per session. — [DataCamp Practice help article](https://support.datacamp.com/hc/en-us/articles/28562143877015) [2025-26]

#### Educative

- Authoring rules: "Each lesson should not take more than 10-15 mins to read."; "Try to have an interactive example in the first 2-3 lessons."; "map out your class material so the students can complete the course in 4-6 weeks." — [Educative author guide: Lesson Creation](https://www.educative.io/courses/author-guide/xl8615lP20P) [AUTHOR-DOC]
- A lesson mixes text and widgets in sequence; widget categories: text, coding, exercise, media, miscellaneous; native support for more than 30 languages. — [Educative author guide](https://www.educative.io/courses/author-guide/qAkxV39X3OD) [AUTHOR-DOC]
- Sample live lesson "Prompting AI as Your Coding Buddy" (Learn Python 3): ~450 words, estimated reading time 2-3 minutes plus widget time; contains an AI prompt widget ("5 Attempts Remaining") and a runnable `main.py` widget; no quiz in that lesson. — [lesson page](https://www.educative.io/courses/learn-python/prompting-ai-as-your-coding-buddy) [PARAPHRASE: counts are the fetch tool's estimates]
- Course page "Learn Python 3 from Scratch": "14 Lessons 5 Quizzes", 6h; lesson titles such as "Compute and Output", "Input and Assign to Variable", "Project: Pythonic Attempt 1"; copy: "No video, no fluff. Just interactive, project-based learning with personalized feedback that adapts to your goals and experience." — [course page](https://www.educative.io/courses/learn-python-3-from-scratch)

#### Hyperskill / JetBrains Academy

- "A topic is a unit of learning": "a theory segment with code challenges and multiple choice quizzes"; projects have a personal Study plan divided into stages made of topics; a course starts with a personalization task set that can mark topics "known" and skip them. — [Getting started with Hyperskill](https://support.hyperskill.org/hc/en-us/articles/8770808176404-Getting-started-with-Hyperskill) [PARAPHRASE except the quoted phrase]
- "each theoretical piece you read is always followed by practical assignments"; "First you solve a few similar problems in each topic so that you fully master the concept". — [Hyperskill: how we teach](https://hyperskill.org/how-we-teach)
- Sample public theory page ("Integrating AI tools into your workflow"): "8 minutes read", six body sections plus "Related topics" and a discussion area; no embedded practice problems (practice is a click away). — [Hyperskill theory step 50011](https://hyperskill.org/learn/step/50011/) [PARAPHRASE; the fetch tool's ~1,300-1,500 word estimate is unreliable and not used]
- Reviewer anecdote: theory arrives in 5-20 minute segments each followed by a small quiz. — [Trustpilot reviews](https://nl.trustpilot.com/review/hyperskill.org?page=6) [SEARCH-SUMMARY; anecdotal; reviews mostly 2023-2024]
- Naming: Hyperskill was formerly JetBrains Academy; a February 2023 restructure made Hyperskill standalone and JetBrains Academy a content provider. — [Wikipedia: Hyperskill](https://en.wikipedia.org/wiki/Hyperskill) [secondary source]

#### Exercism

- A concept exercise's learner-facing docs are `.docs/introduction.md`, `.docs/instructions.md`, `.docs/hints.md`; the introduction should give "just enough context to figure out the solution themselves"; no overall length limit is set (only a blurb <= 350 characters). — [Exercism docs: concept exercises](https://exercism.org/docs/building/tracks/concept-exercises) [AUTHOR-DOC]
- The editor shows the instructions as "Introduction" and "Instructions" headings followed by collapsible "Task N" items (title + body), and an optional "How to debug" section. — [InstructionsPanel.tsx](https://github.com/exercism/website/blob/main/app/javascript/components/editor/panels/InstructionsPanel.tsx), [panels strings](https://github.com/exercism/website/blob/main/app/javascript/i18n/en/components-editor-panels.ts) [CODE]
- The docs do not say an exercise teaches exactly one concept (their metadata example lists two concepts). — [Exercism docs: concept exercises](https://exercism.org/docs/building/tracks/concept-exercises)

### Inferences

- The "feels step-by-step" threshold in the two most explicit sources is about one short read plus one visible change: freeCodeCamp steps average ~40 words (about 10-12 seconds at 200-250 words per minute) and Codecademy caps a whole narrative at 250 words (about 1-1.25 minutes) with several one-task checkpoints.
- Granularity differs by roughly an order of magnitude: freeCodeCamp splits one small project into 42-66 steps, while Codecademy fits 6-10 exercises (18-50 minutes) in a lesson and DataCamp pairs one 3-4 minute video with 2-4 exercises.
- Reading-heavy platforms keep one reading page between roughly 200 words (Boot.dev) and an 8-15 minute read (Hyperskill sample, Educative cap), and nearly all attach a doing/checking element (assignment, widget, 3 questions); Hyperskill is the exception because its theory page has no embedded practice.
- "One concept per unit" is enforced indirectly through "one task per checkpoint/step" (Codecademy, freeCodeCamp) and "one learning objective per lesson" (DataCamp), not as a numeric concept cap.

### Gaps

- No platform states a hard "N concepts per unit" rule; Codecademy's docs explicitly lack cognitive-load guidance (see source above).
- Boot.dev and Hyperskill word/minute figures rest on one or two sample pages and fetch-tool estimates; I found no Boot.dev or Hyperskill authoring standards.
- freeCodeCamp Theory-lesson statistics use only 9 lessons (the unauthenticated GitHub API rate limit stopped a larger sample); step statistics cover 4 workshops.
- Educative lengths come from one author guideline and one sample lesson; Exercism has no length guidance; the date of Codecademy's authoring docs is not shown (they cite a January 2022 data point).
- DataCamp authoring pages conflict (4 vs 3 chapters; 44-60 exercises per course); I could not tell which is current.

## 2. Page layout: split pane? what sits where, how big, does instruction text scroll inside its pane?

### Takeaway

Task-first platforms use instructions + editor + output panes; the details are documented only for freeCodeCamp (3 resizable panes, default flex 1 : 1 : 0.7, instruction pane scrolls internally, a "lower jaw" action strip under the editor) and Exercism (editor left, tabbed Instructions/Tests/Results/Feedback/Assistant/Get help on the right, right pane min width 400 px). Codecademy documents a narration-first multi-pane layout and control placement but not pane sizes; Educative and Hyperskill theory are scrolling single-column pages.

### Cited Findings

#### freeCodeCamp

- Desktop uses `react-reflex` resizable panes: `instructionPane`, `editorPane` (code, with an optional tests/console pane below), `previewPane`, optional `notesPane`; default `layoutState` flex values: instruction 1, editor 1, preview 0.7, notes 0.7, tests 0.3 (code pane 1). — [show.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/classic/show.tsx), [desktop-layout.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/classic/desktop-layout.tsx) [CODE]
- Which panes are shown (instructions, console, preview, notes) is saved in `localStorage` under `layoutPaneBooleans`. — [desktop-layout.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/classic/desktop-layout.tsx) [CODE]
- Instruction text scrolls inside its pane: `.instructions-panel { overflow-y: scroll; height: 100%; width: 100%; }`. — [side-panel.css](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/components/side-panel.css) [CODE]
- For step-based challenges (editable-region boundaries) the side-panel test console is not used on desktop (`showSidePanelTests = isMobile || !hasEditableBoundaries`). Both layouts render an `IndependentLowerJaw` strip (desktop: at the bottom of the editor pane, under the code and tests sub-panes; mobile: below the tab content); it holds: a dismissible hint box showing only the first failing test's message (lightbulb icon), an optional Socrates AI-hint box, a success box ("Congratulations. Your code passes." with a minified block progress bar, a share button on the last step of a block, and "Sign in to save your progress" for signed-out users), and a button row: a primary button (left) plus icon buttons on the right (Ask Socrates, Reset or Save+Revert, Help). — [show.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/classic/show.tsx), [desktop-layout.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/classic/desktop-layout.tsx), [mobile-layout.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/classic/mobile-layout.tsx), [independent-lower-jaw.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/components/independent-lower-jaw.tsx), [translations.json](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/i18n/locales/english/translations.json) [CODE]
- The editor tracks an "editable region" (`editableRegionBoundaries`); step seed code marks it with `--fcc-editable-region--`. — [editor.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/classic/editor.tsx), [step 1 file](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/curriculum/challenges/english/blocks/workshop-cat-photo-app/5dc174fcf86c76b9248c6eb2.md) [CODE]
- A workshop whose first step has `demoType: onLoad` opens a "Here's a preview of what you will build" modal on load; labs use `demoType: onClick` (demo on demand). — [show.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/classic/show.tsx), [translations.json](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/i18n/locales/english/translations.json), [lab file](https://github.com/freeCodeCamp/freeCodeCamp/tree/main/curriculum/challenges/english/blocks/lab-blog-post-card) [CODE]
- Editor tab labels in the UI strings: Code, Tests, Restart, Restart Step, Console, Instructions, Notes, Preview, Editor, Interactive Editor, Terminal. — [translations.json](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/i18n/locales/english/translations.json) [CODE]

#### Codecademy

- The learning environment "usually" has 2-5 panes, each an ARIA region; "the first pane is always the narration pane" (heading "Narrative": introduction, checkpoints, additional resources); then Code Editor (VS Code-like shortcuts; F1 lists them), Output Terminal / Terminal, and Web Browser (URL bar above an embedded iframe). — [Codecademy Accessibility Guide](https://help.codecademy.com/hc/en-us/articles/360056641953-Accessibility-Guide) [2026 help center; PARAPHRASE for the pane list]
- Authors choose a layout: a Code Editor combined with Output Terminal, Terminal, Web Browser, Image, SQL Preview or Read-Only Code Editor; with Autosave on there is no Run button; with a Terminal present the "Check Work" button replaces "Run". The docs do not state relative sizes or which side holds what. — [Code Editor layout doc](https://curriculum-documentation.codecademy.com/exercises/le-layouts/code-editor-layout/) [AUTHOR-DOC]
- Control placement (help article created 2021-03-16, last updated 2024-11-07): "Course Menu" at top left beside "My Home" (shows the syllabus and progress, lets you switch exercise); "Back"/"Next" moved from the middle code panel to the right corner; "Reset Exercise" stays beneath the code editor; "Get Unstuck" moved "from the bottom right corner to the upper right corner"; a "Tools" button at top right holds accessibility toggles and font size. — [Updates to our Learning Environment](https://help.codecademy.com/hc/en-us/articles/1260803449210-Updates-to-our-Learning-Environment) [PARAPHRASE except the quoted phrase]
- Hints sit at the end of the instructions in the bottom left of the page, and each exercise has its own Q&A Forum link at the bottom of the exercise editor. — [Understanding Your Code (updated 2026-05-24)](https://help.codecademy.com/hc/en-us/articles/220914987-Understanding-Your-Code) [PARAPHRASE]
- The Output Terminal is a display-only pane (learners cannot type into it) that shows results/errors after "Run". — [Output Terminal layout doc](https://curriculum-documentation.codecademy.com/exercises/le-layouts/output-terminal-layout/) [AUTHOR-DOC; SEARCH-SUMMARY]
- A 2015 Codecademy post on redesigning the learning environment lists minimizing cognitive overload among five lessons learned. — [Medium: Redesigning our learning environment](https://medium.com/about-codecademy/redesigning-our-learning-environment-what-we-learned-a001fac0708f) [OLDER 2015; SEARCH-SUMMARY; page returned 403]

#### Boot.dev

- Logged-out view of a Python reading lesson shows: top nav (Courses, Training, Pricing, Leaderboard, Community, Sign In, "Sound effects on"), a "Difficulty and progress" panel (XP such as "0 / 3000 xp", streak, "sprees", "embers", XP Potion), chapter and lesson pickers, and "Back" (ctrl+,) / "Next" (ctrl+.) buttons; the lesson is locked with "This lesson's interactive features are locked, please log in to keep using them". — [Boot.dev lesson "Boots"](https://www.boot.dev/lessons/e4fac74c-9d67-41ad-a85c-c579cb3ad76f) [PARAPHRASE]
- Coding lessons have a "test panel": "You'll find each lesson's CLI commands in the test panel." and "Submit the lesson from the test panel." — [Boot.dev lesson "Welcome to BookBot"](https://www.boot.dev/lessons/6120f97b-117f-4a84-94d6-a3436f21f1a4) [PARAPHRASE]. Another lesson tells learners to "copy and paste the run command from the right" — [Boot.dev lesson search result](https://www.boot.dev/lessons/65e6780d-fdde-447a-9898-b30b73793a3a) [SEARCH-SUMMARY]
- The Boots chat sits below the lesson explanation. — [Boot.dev lesson "Boots"](https://www.boot.dev/lessons/e4fac74c-9d67-41ad-a85c-c579cb3ad76f) [PARAPHRASE]
- [2025] "The sidenav is gone! We've added all its functionality to the main topnav as well as the in-course menu." — [Boot.dev Beat, March 2025](https://www.boot.dev/blog/news/bootdev-beat-2025-03). [2026] "On desktop, course navigation was redesigned to fit longer course, chapter, and lesson names." — [Boot.dev Beat, July 2026](https://www.boot.dev/blog/news/bootdev-beat-2026-07)

#### DataCamp

- The instructor docs' annotated screenshot labels: exercise title (above the context), context, instructions (below the context), hint button, script/solution window, console/slides tabs, console/shell. They do not say which side holds what. — [Coding exercise anatomy](http://instructor-support.datacamp.com/en/articles/2347523-coding-exercise-anatomy) [AUTHOR-DOC]
- Learner help refers to "Take Hint" and "Show Answer" options "directly under the exercise instructions". — [DataCamp isn't accepting my answer](https://support.datacamp.com/hc/en-us/articles/360001550654-DataCamp-isn-t-accepting-my-answer) [PARAPHRASE]
- One reviewer says the coding space feels cramped. — [G2 reviews](https://www.g2.com/products/datacamp) [SEARCH-SUMMARY; anecdotal]

#### Educative

- Lessons are scrolling pages in which text and widgets alternate; the sample lesson showed breadcrumbs, a collapsible left table of contents (5 sections), a progress indicator ("0%"), and a code widget with file label `main.py`, a "Python 3.14.0" label and a "Run" button. — [lesson page](https://www.educative.io/courses/learn-python/prompting-ai-as-your-coding-buddy) [PARAPHRASE]
- The Run JS widget is described as offering three layouts: Default (one tab at a time), Side-by-side, Show Output below. — [Educative author-guide pages returned by search](https://www.educative.io/courses/author-guide/gxQy88PwQEj) [SEARCH-SUMMARY; page not individually verified]

#### Hyperskill / JetBrains Academy

- Theory page chrome: breadcrumb, top buttons "Skip topic" and "Go to practice", a "Table of contents" sidebar, end-of-page "Start practicing", "Report a typo", "Related topics", "Comments", "Useful links", "Show discussion", and a like counter ("33 learners liked this piece of theory. 4 didn't like it."). No Next or hint buttons appear on the theory page. — [Hyperskill theory step 50011](https://hyperskill.org/learn/step/50011/) [PARAPHRASE]
- Theory and quizzes are done online with no IDE; code challenges can be solved in the browser or in an IDE; projects are designed mainly for a JetBrains IDE. — [Getting started with Hyperskill](https://support.hyperskill.org/hc/en-us/articles/8770808176404-Getting-started-with-Hyperskill) [PARAPHRASE]
- [2025] Hyperskill courses moved from the JetBrains Academy plugin to a dedicated Hyperskill plugin; "Hyperskill courses won't be supported in the JetBrains Academy plugin after this date" (2025-12-11). — [JetBrains blog, Dec 9, 2025](https://blog.jetbrains.com/education/2025/12/09/hyperskill-gets-its-own-plugin-inside-jetbrains-ides/); [Hyperskill support article](https://support.hyperskill.org/hc/en-us/articles/41709631965716-Important-information-New-Hyperskill-plugin-for-IDEs) (last updated 2026-09-30)

#### Exercism

- Docs: "The left-hand side contains the editor ... The right-hand side contains the instructions"; "Run Tests" shows results on the right; "Submit" after the tests pass. — [Exercism: using the online editor](https://exercism.org/docs/using/solving-exercises/using-the-online-editor) [PARAPHRASE for the sentence fragments]
- Code: a header (Back to Exercise, "Track / Exercise" title, Settings, More, keyboard-shortcuts button) above a `SplitPane` with `rightMinWidth={400}`; left = code editor + footer containing a status summary, a "Stuck? Get help" button, "Run Tests" and "Submit"; right = tabs Instructions, Tests (only if the exercise supplies a tests panel), Results, Feedback (only once an iteration exists), AI assistant, Get help. The divider is draggable and the width is persisted in `localStorage` (`split-pane-editor`). — [Editor.tsx](https://github.com/exercism/website/blob/main/app/javascript/components/Editor.tsx), [SplitPane.tsx](https://github.com/exercism/website/blob/main/app/javascript/components/common/SplitPane.tsx), [Header.tsx](https://github.com/exercism/website/blob/main/app/javascript/components/editor/Header.tsx), [tabs strings](https://github.com/exercism/website/blob/main/app/javascript/i18n/en/components-editor-tabs.ts) [CODE]
- For concept exercises the docs say the test file "is not shown to the student when doing in-browser coding"; the code nevertheless renders a Tests tab whenever a tests panel is supplied. — [Exercism docs: concept exercises](https://exercism.org/docs/building/tracks/concept-exercises), [Editor.tsx](https://github.com/exercism/website/blob/main/app/javascript/components/Editor.tsx) [CODE; the two statements are not reconciled]

### Inferences

- Common pattern: instructions come first (Codecademy "always" first; freeCodeCamp leftmost; Exercism right-hand but tabbed), the editor is central, output/preview/test results last; resizable and persisted layouts (freeCodeCamp, Exercism) let learners trade instruction width for code width.
- Only freeCodeCamp is verified to scroll the instruction text inside a fixed-height pane (the page itself does not scroll); the same is plausible for Codecademy/Exercism but unverified.
- freeCodeCamp's default ratio 1 : 1 : 0.7 implies roughly 37% / 37% / 26% of the width for instructions / editor / preview (my arithmetic from the flex values).
- A single action strip under the editor (freeCodeCamp lower jaw, Exercism footer with Run Tests/Submit, Codecademy Run/Check Work plus Back/Next at top right) keeps the "what do I press next" decision and the failure feedback out of the instruction text.

### Gaps

- Pane sides and sizes for Codecademy, Boot.dev, DataCamp, Educative and Hyperskill code challenges are not stated in any source I could read; screenshots were not available.
- Whether instruction text scrolls inside its own pane is verified only for freeCodeCamp.
- Hyperskill's web code-challenge screen and JetBrains Academy IDE task panel are undocumented in what I could retrieve.
- Educative's Next/Previous/Mark-complete controls were not visible in the logged-out sample.

## 3. How does a learner move forward (Next, Run/Check gating, auto-advance, numbered steps, progress)? Is moving on locked until the check passes?

### Takeaway

Step-based platforms gate advancing on an automatic check with a single primary button that changes state (freeCodeCamp "Check Your Code" becomes "Submit and continue" once all tests pass; Exercism "Submit" is disabled until tests pass); Codecademy offers Back/Next at top right and checks checkpoints automatically, with instruction-based exercises explicitly ungated. Reading pages use explicit navigation (Hyperskill "Go to practice"/"Skip topic", Boot.dev Back/Next with keyboard shortcuts).

### Cited Findings

#### freeCodeCamp

- Lower-jaw primary button: "Check Your Code" (tooltip shows the shortcut "Ctrl + Enter", or "⌘ + Enter" on macOS); when every test passes the same slot becomes "Submit and continue" and keyboard focus moves to it (or to the sign-in link for signed-out users). The success box says "Congratulations. Your code passes." and shows a minified block progress bar; screen readers are told the block's percent complete. — [independent-lower-jaw.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/components/independent-lower-jaw.tsx), [translations.json](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/i18n/locales/english/translations.json) [CODE]
- On a failed check the lower jaw shows the message of the first failing test only (dismissible); other strings in the file include rotating failure messages "Sorry, your code does not pass. Try again. / Keep trying. / You're getting there. / Hang in there. / Don't give up." and, for lessons with questions, "Check your answer", "Next question", "Sorry, that's not the right answer. Give it another try?", "Correct!"/"Incorrect.", "Finish the quiz". — [independent-lower-jaw.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/components/independent-lower-jaw.tsx), [translations.json](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/i18n/locales/english/translations.json) [CODE]
- Other button strings that exist in the file: "Run the Tests (Ctrl + Enter)", "Submit and go to next challenge (Ctrl + Enter)", "Go to next challenge", "Reset This Step" / "Reset this lesson" (confirm dialog: "Are you sure you wish to reset this lesson ... This cannot be undone."). Which flows still use them was not traced. — [translations.json](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/i18n/locales/english/translations.json) [CODE]
- Progress strings: "{{completedCount}} of {{totalChallenges}} challenges completed", "{{percent}}% complete", "Upcoming Lessons". Each step is titled "Step N"; whether the step page itself shows "N of 42" was not verified. — [translations.json](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/i18n/locales/english/translations.json), [step 1 file](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/curriculum/challenges/english/blocks/workshop-cat-photo-app/5dc174fcf86c76b9248c6eb2.md) [CODE]
- [OLDER Dec 27, 2021] Each step has its own tests and the editor moves you to the next step once they pass; the core loop is reading a few sentences, typing the next line of code and running the tests. — [freeCodeCamp news, Dec 27, 2021](https://www.freecodecamp.org/news/responsive-web-design-certification-redesigned/) [PARAPHRASE]
- Module quiz: 20 questions, 18 correct to pass; each module closes with a review page. — [freeCodeCamp news, Dec 2, 2025](https://www.freecodecamp.org/news/freecodecamps-new-responsive-web-design-certification-is-now-live/)

#### Codecademy

- "Next" advances the lesson after you submit or run code; "Back" returns to the previous completed exercise and is not shown on quizzes; the Course Menu shows the syllabus with progress status and lets you switch exercises. — [Updates to our Learning Environment](https://help.codecademy.com/hc/en-us/articles/1260803449210-Updates-to-our-Learning-Environment) (updated 2024-11-07) [PARAPHRASE]
- Exercises: submitted code is checked automatically (correct code completes the checkpoint; incorrect code shows an error explaining what went wrong). Projects: learners mark checkpoints complete themselves (click, or Enter/Space when focused). — [Accessibility Guide](https://help.codecademy.com/hc/en-us/articles/360056641953-Accessibility-Guide) [PARAPHRASE]
- Instruction-based exercises: learners can advance without passing tests. — [Exercise Standards](https://curriculum-documentation.codecademy.com/exercises/exercise-standards/) [AUTHOR-DOC]
- Savepoints: an initial savepoint (restored by Reset) and a final savepoint that replaces learner code on "Get Solution"; authors verify "the final savepoint passes all checkpoints"; "If you're getting a gray X on any of the checkpoints, it's possible you have a syntax error somewhere in your test". — [Exercise Workspace Standards](https://curriculum-documentation.codecademy.com/exercises/exercise-workspace-standards/), [Workspace Review Checklist](https://curriculum-documentation.codecademy.com/exercises/workspace-checklist/) [AUTHOR-DOC]

#### Boot.dev

- "Back" (ctrl+,) and "Next" (ctrl+.) buttons on lesson pages. — [Boot.dev lesson "Boots"](https://www.boot.dev/lessons/e4fac74c-9d67-41ad-a85c-c579cb3ad76f) [PARAPHRASE]
- Running and submitting are separate: `bootdev run <id>` runs checks without submitting; `bootdev run -s <id>` submits and marks the lesson complete when it passes; the "Boots" lesson assignment tells the learner to run the code without submitting it first. — [Boot.dev lesson "Welcome to BookBot"](https://www.boot.dev/lessons/6120f97b-117f-4a84-94d6-a3436f21f1a4), [Boot.dev lesson "Boots"](https://www.boot.dev/lessons/e4fac74c-9d67-41ad-a85c-c579cb3ad76f) [PARAPHRASE]
- [2026] Quizzes: "Answer a question correctly and the next one opens up; finish the whole set to complete the lesson and earn rewards." — [Boot.dev Beat, July 2026](https://www.boot.dev/blog/news/bootdev-beat-2026-07)
- Progress/reward chrome: XP bar, difficulty, streaks and "sprees", gems. — [Boot.dev lesson "Boots"](https://www.boot.dev/lessons/e4fac74c-9d67-41ad-a85c-c579cb3ad76f) [PARAPHRASE]

#### DataCamp

- An exercise completes on a correct submission (SCT passes, success message shown); submitting from the solution window completes the exercise but awards no XP. SCT feedback after an incorrect submission is headed "Incorrect Submission", highlights the offending code, and reports only the first error. — [Coding exercise anatomy](http://instructor-support.datacamp.com/en/articles/2347523-coding-exercise-anatomy) [AUTHOR-DOC; PARAPHRASE]
- "Learners can run their code as many times as they like before submitting it." — [Course coding exercises](http://instructor-support.datacamp.com/en/articles/2375526-course-coding-exercises) [AUTHOR-DOC]

#### Hyperskill / JetBrains Academy

- Theory pages move on through "Go to practice" / "Skip topic" (top) and "Start practicing" (bottom); no progress bar was visible beyond the reading time. — [Hyperskill theory step 50011](https://hyperskill.org/learn/step/50011/) [PARAPHRASE]
- Daily pacing features: "Problem of the Day" with adjustable reminders; one user review says the free plan "resets every 24 hours to allow the next 10 problems for the day" (anecdotal). — [Hyperskill iOS app listing](https://apps.apple.com/us/app/hyperskill-learn-to-code/id1637230833) [PARAPHRASE]
- JetBrains Academy plugin 2023.6: "Peek Solution" shows the expected solution only after the task is solved. — [JetBrains blog, 2023-06-29](https://blog.jetbrains.com/education/2023/06/29/jetbrains-academy-plugin-2023-6-is-available/) [OLDER 2023; SEARCH-SUMMARY]

#### Exercism

- "Run Tests" and "Submit" live in the editor footer; "Submit" is disabled with the message "You need to get the tests passing before you can submit your solution"; "Run Tests" is disabled when "You have not made any changes since you last ran the tests"; the Results panel says "Run tests to check your code" and "We'll run your code against tests to check whether it works, then give you the results here."; when a test run starts the right pane switches to the Results tab. — [SubmitButton strings](https://github.com/exercism/website/blob/main/app/javascript/i18n/en/components-editor-SubmitButton.tsx.ts), [RunTestsButton strings](https://github.com/exercism/website/blob/main/app/javascript/i18n/en/components-editor-RunTestsButton.tsx.ts), [panels strings](https://github.com/exercism/website/blob/main/app/javascript/i18n/en/components-editor-panels.ts), [Editor.tsx](https://github.com/exercism/website/blob/main/app/javascript/components/Editor.tsx) [CODE]
- Mentoring requests also need passing tests: "you can't submit a mentoring requests until you get the tests passing". — [GetHelp strings](https://github.com/exercism/website/blob/main/app/javascript/i18n/en/components-editor-GetHelp.ts) [CODE]

### Inferences

- Pattern worth copying: one primary button whose label and state change with the check result (freeCodeCamp) or is disabled until tests pass (Exercism), plus a keyboard shortcut (Ctrl/Cmd+Enter at freeCodeCamp), so the learner never has to choose between "Run", "Check" and "Next"; showing only the first failing test keeps feedback to one thing at a time.
- Gating is per-check, not per-lesson: Codecademy and DataCamp ungate non-testable steps and DataCamp allows a no-XP "solution" completion, so a stuck learner can still move on without a pass.
- Progress is shown at block or course level (freeCodeCamp minified progress bar and counts, Codecademy Course Menu, Boot.dev XP) rather than as "step 3 of 12" on the step screen in the evidence I found.
- freeCodeCamp's step checks are JS assertions over the learner's source text and the rendered DOM (see the step file), which is how a pass/fail is produced without a human.

### Gaps

- Boot.dev: whether Next is locked until Submit passes in browser lessons is not stated in sources I could read.
- Educative: Next/Previous/"mark as complete" behavior unknown (logged-out sample showed none).
- Codecademy: that checkpoint exercises block Next until tests pass is inferred from the instruction-based exception and checklist wording, not stated outright.
- DataCamp: exact post-submit "Continue" behavior and the "Submit Answer"/"Run Code" labels were not confirmed in a primary learner-facing source.
- Hyperskill code-challenge progression and any "lives" mechanic are known only from anecdotal reviews.
- freeCodeCamp: which UI still uses the "Submit and go to next challenge" strings was not traced.

## 4. How are explanation and practice interleaved?

### Takeaway

Everyone pairs short explanation with immediate doing, at different grains: freeCodeCamp embeds a few sentences in each step and later reinforces with Theory -> Workshop -> Lab -> Review -> 20-question quiz; Codecademy puts a <250-word narrative and 1-task checkpoints in one pane; DataCamp front-loads a 3-4 minute video then 2-4 exercises; Boot.dev and Educative put a short reading section above an assignment or inline widget; Hyperskill separates an ~8-minute theory page from a practice list; Exercism puts intro and tasks beside the editor.

### Cited Findings

#### freeCodeCamp

- Step-level [OLDER 2021]: teach "just in time" with "only a few sentences of explanation at a time"; steps keep learners "in a tight feedback loop – with failing tests, error messages, and hints – the entire way through". — [freeCodeCamp news, Dec 27, 2021](https://www.freecodecamp.org/news/responsive-web-design-certification-redesigned/)
- Module-level [2025]: lessons supply theory and context; workshops are guided projects broken into steps; a lab gives a list of user stories and you pass the tests to complete it; a review page and a 20-question quiz close the module; lessons include an interactive editor so you can see previews of the code. — [freeCodeCamp news, Dec 2, 2025](https://www.freecodecamp.org/news/freecodecamps-new-responsive-web-design-certification-is-now-live/) [PARAPHRASE]
- Theory lessons can embed runnable examples: `:::interactive_editor` blocks; UI string: "Turn static code examples into interactive editors. This allows you to edit and run the code directly on the page." — [review-basic-css file](https://github.com/freeCodeCamp/freeCodeCamp/tree/main/curriculum/challenges/english/blocks/review-basic-css), [translations.json](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/i18n/locales/english/translations.json) [CODE]
- Each step's failure messages teach; example (step 1): "Your `h1` tags should be in lowercase. By convention, all HTML tags are written in lowercase." — [step 1 file](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/curriculum/challenges/english/blocks/workshop-cat-photo-app/5dc174fcf86c76b9248c6eb2.md) [CODE]

#### Codecademy

- Narrative (intro/concept) and checkpoints (tasks) share the first pane; a lesson starts with an introduction and ends with a review; hints "should not introduce new material or syntax". — [Exercise Standards](https://curriculum-documentation.codecademy.com/exercises/exercise-standards/), [Lesson Standards](https://curriculum-documentation.codecademy.com/lessons/lesson-standards/) [AUTHOR-DOC]
- Learners can hover terms in courses to "see the definition on screen" (inline glossary). — [Codecademy blog, updated 2024-05-09](https://www.codecademy.com/resources/blog/new-learning-environment-platform-features)

#### Boot.dev

- A reading section is followed by an "Assignment" in the same lesson (e.g. "Boots": explanation, then run the broken code, find what is wrong, use Boots, fix it); the sample chapter listing runs from "Introduction" to a final "Quiz"; since July 2026 multi-question quizzes sit inside one lesson. — [Boot.dev lesson "Boots"](https://www.boot.dev/lessons/e4fac74c-9d67-41ad-a85c-c579cb3ad76f) [PARAPHRASE], [Boot.dev Beat, July 2026](https://www.boot.dev/blog/news/bootdev-beat-2026-07)

#### DataCamp

- Lesson = video (3-4 minutes) then 2-4 exercises that apply the video's objective; "students learn best when their hands are on the keyboard". — [DataCamp instructor guide: courses](https://instructor-support.datacamp.com/en/articles/2360597-datacamp-courses) [AUTHOR-DOC; PARAPHRASE]
- Learner-facing pedagogy post [OLDER 2020]: "short coding challenges that closely match the contents of courses to reinforce learning"; video length limit "based on a research post by edX on optimal video length for student engagement"; longer videos "would spoil the flow in courses". — [DataCamp: Online learning and pedagogy at DataCamp, Apr 6, 2020](https://www.datacamp.com/blog/online-learning-and-pedagogy-at-datacamp)
- Scaffolding by fill-in-the-blank placeholders in sample code, with comments acting as "abbreviated instructions". — [Course coding exercises](http://instructor-support.datacamp.com/en/articles/2375526-course-coding-exercises) [AUTHOR-DOC]

#### Educative

- Text and widgets alternate in one scrolling page; authors are told to include an interactive example in the first 2-3 lessons; the sample lesson combines ~450 words of text with an AI-prompt widget and a code runner. — [Lesson Creation](https://www.educative.io/courses/author-guide/xl8615lP20P), [lesson page](https://www.educative.io/courses/learn-python/prompting-ai-as-your-coding-buddy) [AUTHOR-DOC; PARAPHRASE]

#### Hyperskill / JetBrains Academy

- Theory is reading-only (no embedded practice on the sample page); practice follows as code challenges and quizzes; "Reading or watching educational content without applying it right away has proved to be enjoyable but ineffective." — [Hyperskill theory step 50011](https://hyperskill.org/learn/step/50011/), [Hyperskill: how we teach](https://hyperskill.org/how-we-teach)
- Projects pose a challenge per stage and topics "help you gather the knowledge to withstand this challenge". — [Hyperskill: how we teach](https://hyperskill.org/how-we-teach)

#### Exercism

- The Instructions panel shows Introduction, Instructions and tasks while the editor stays visible; the Hello World exercise's Introduction has a "Welcome to Hello, World!" video. — [InstructionsPanel.tsx](https://github.com/exercism/website/blob/main/app/javascript/components/editor/panels/InstructionsPanel.tsx), [panels strings](https://github.com/exercism/website/blob/main/app/javascript/i18n/en/components-editor-panels.ts) [CODE]

### Inferences

- Two interleaving grains exist: "in-step" (freeCodeCamp, Codecademy, Exercism: explanation and the edit on the same screen) and "alternating blocks" (DataCamp video then exercises; Hyperskill theory then practice; freeCodeCamp Theory then Workshop). Beginner-friendly step flows lean on in-step explanation with a longer reinforcement layer afterwards.
- Reading pages are paired with low-cost checks (3 MCQs at freeCodeCamp, quizzes at Boot.dev/Educative), suggesting that a text page without any check is treated as incomplete practice.

### Gaps

- Educative quiz/challenge widget behavior and ordering within lessons not retrieved.
- Hyperskill's practice-problem layout and the ratio of theory to practice per topic are undocumented in what I could read.
- Exercism's relation between Concept Exercise and Practice Exercise lesson flow is not described in the retrieved pages.

## 5. Where do hints, solutions, "get unstuck" and AI help appear?

### Takeaway

Every platform uses a ladder: automatic error/failing-test message first, then on-demand hints (hidden by default), then a solution or community route, with a recent layer of "Socratic" AI that nudges rather than answers (Codecademy AI Learning Assistant, Boot.dev Boots, freeCodeCamp "Ask Socrates (beta)", Exercism AI assistant for Insiders, JetBrains Academy AI hints, Educative AI widget). AI help is usually rate-limited or priced and sometimes requires an attempt first.

### Cited Findings

#### Codecademy

- Hints: hidden by default, must be revealed, may show the syntax needed but "should not give exact solution code" and "should not introduce new material or syntax"; shown at the end of the instructions at bottom left. — [Exercise Standards](https://curriculum-documentation.codecademy.com/exercises/exercise-standards/) [AUTHOR-DOC], [Understanding Your Code](https://help.codecademy.com/hc/en-us/articles/220914987-Understanding-Your-Code) [PARAPHRASE]
- "Get Unstuck" menu (upper right): Concept Review, Solution Code ("Get Code Solution"), report a bug, contact Support; where applicable also a code-versus-solution comparison and FAQs. Projects are freeform and have no solution. — [Updates to our Learning Environment](https://help.codecademy.com/hc/en-us/articles/1260803449210-Updates-to-our-Learning-Environment), [Understanding Your Code](https://help.codecademy.com/hc/en-us/articles/220914987-Understanding-Your-Code) [PARAPHRASE]
- [2024] AI Learning Assistant: highlight code and click "Explain code"; the assistant helps with errors; "AI-powered hints and assistance as you work through select practice projects" ("quick clues that tell you if you're on the right track or nudge you toward the next step to take"). The blog says the features require Codecademy Pro or Plus. — [Codecademy blog (original Feb 2024, updated 2024-05-09)](https://www.codecademy.com/resources/blog/new-learning-environment-platform-features)
- Design intent: the assistant should "first give a hint" before the correct answer, "does not go out of scope" of the current checkpoint/lesson, and act as a "study buddy or tutor"; the team built a prototype with Streamlit and LangChain. — [Behind the Build: AI Learning Assistant, 2024-05-09](https://www.codecademy.com/resources/blog/behind-the-build-ai-learning-assistant)
- Conflict: the help-center article "AI Features available on Codecademy" reportedly says the assistant reads the course, instructions and solution code, free learners get a limited number of prompts while Pro/Plus get unlimited use, and it can be switched off from the Tools menu in the top-right. — [Help article](https://help.codecademy.com/hc/en-us/articles/23400751016859-AI-Features-available-on-Codecademy) [SEARCH-SUMMARY; page returned 403; undated]; contradicts the 2024 blog's Pro/Plus-only statement above
- Each exercise has its own Q&A forum link at the bottom of the exercise editor; Codecademy Community clubs for broader help. — [Understanding Your Code](https://help.codecademy.com/hc/en-us/articles/220914987-Understanding-Your-Code) [PARAPHRASE]

#### Boot.dev

- Boots is a bear-wizard AI chatbot below the lesson explanation; it has access to the lesson including the official solution, the assignment and your code changes, and is designed to guide with questions rather than give answers (Socratic). Cost: "Starting a conversation with Boots before you've completed a lesson costs 1 baked salmon" "or, if you don't have one, 50% of the XP for the lesson"; "Chatting with Boots after you've completed a lesson is free". — [Boot.dev lesson "Boots"](https://www.boot.dev/lessons/e4fac74c-9d67-41ad-a85c-c579cb3ad76f) [PARAPHRASE for the description/placement/access; the cost sentences were quoted]
- [2025] Boots "now automatically can see the state of your code editor without you ever needing to paste in your code"; after completion it focuses on deepening understanding of the topic; models updated to the latest from OpenAI, Anthropic and Google (June 2025); "primarily powered by Anthropic's Claude 3.7 Sonnet" (March 2025). — [Boot.dev Beat, June 2025](https://www.boot.dev/blog/news/bootdev-beat-2025-06), [Boot.dev Beat, March 2025](https://www.boot.dev/blog/news/bootdev-beat-2025-03)
- [2026] Boots can generate quizzes in the Training Grounds; in-browser editor gets one-click formatting. — [Boot.dev Beat, July 2026](https://www.boot.dev/blog/news/bootdev-beat-2026-07)

#### freeCodeCamp

- First line of help = the first failing test's message, shown in a dismissible hint box in the lower jaw after "Check Your Code" (the step file's `# --hints--` entries supply the messages). — [independent-lower-jaw.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/components/independent-lower-jaw.tsx), [step 1 file](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/curriculum/challenges/english/blocks/workshop-cat-photo-app/5dc174fcf86c76b9248c6eb2.md) [CODE]
- The "Help" icon in the lower jaw opens a "Get Help" modal: a text warning to try Read-Search-Ask and search the forum first, then buttons "Get a Hint" (opens a guide URL or a forum search link in a new tab), "Watch a video" (only if the step has one) and "Create a help post on the forum" (a form that requires ticking two statements - "I have tried the Read-Search-Ask method" and "I have searched for similar questions that have already been answered on the forum" - and a description of 50-500 characters per the `learn.min-50-max-500` string). — [help-modal.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/components/help-modal.tsx), [translations.json](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/i18n/locales/english/translations.json) [CODE]
- [2026] "Ask Socrates (beta)" AI hint: an icon button in the lower jaw, shown only when the account has access, the `show-socrates` feature flag is on and the locale is English; after two failed checks a dot flashes on the button until first click; the result panel shows a loading skeleton, the hint, "N/M hints used today" and, for non-donors who hit the limit, a "become a supporter" call to action ("Supporters get higher daily limits."). UI strings show it requires running the check first ("Check your code before asking Socrates for a hint."), requires some code ("Please write some code before asking Socrates for a hint."), enforces a daily limit ("You have reached the daily hint limit. Please try again tomorrow.") and a short-term rate limit. — [independent-lower-jaw.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/components/independent-lower-jaw.tsx), [translations.json](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/i18n/locales/english/translations.json) [CODE]
- Socrates timeline in the repo: PR "feat: add socrates" opened 2026-01-22 (closed), "revert: add socrates" 2026-04-07, "feat(tools): add socrates-ai-service for AI Socratic hints" 2026-05-08; an issue on 2026-07-10 mentions "the new 'ask socrates' button"; issues about wrong hints dated 2026-09-16, 2026-09-21 and 2026-10-01 (e.g. "Socrates fails to diagnose the issue", "Socrates giving wrong hints"). — [GitHub issue/PR search](https://api.github.com/search/issues?q=repo:freeCodeCamp/freeCodeCamp+socrates), [issue #70552](https://github.com/freeCodeCamp/freeCodeCamp/issues/70552), [issue #70262](https://github.com/freeCodeCamp/freeCodeCamp/issues/70262), [issue #70093](https://github.com/freeCodeCamp/freeCodeCamp/issues/70093), [PR #67290](https://github.com/freeCodeCamp/freeCodeCamp/pull/67290)
- Reset: the lower jaw's Reset icon (or Save + Revert for signed-in saved challenges) restores code; step failure copy can say "You can restart the step to restore the original indentation." — [independent-lower-jaw.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/components/independent-lower-jaw.tsx), [step 6 file](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/curriculum/challenges/english/blocks/workshop-cat-photo-app/5dc23991f86c76b9248c6eb8.md) [CODE]

#### DataCamp

- Hint: "Show Hint" button or Ctrl+H (instructor docs); learner help calls the options "Take Hint" and "Show Answer" under the instructions. "Hints should get students ~50% of the way to the answer." Solution via "Show Answer" (hotkey pressed twice because the first press shows the hint); submitting from the solution window completes the exercise with no XP. SCT feedback reports only the first error. — [Coding exercise anatomy](http://instructor-support.datacamp.com/en/articles/2347523-coding-exercise-anatomy), [DataCamp isn't accepting my answer](https://support.datacamp.com/hc/en-us/articles/360001550654-DataCamp-isn-t-accepting-my-answer) [PARAPHRASE for the learner-help wording]
- Labels differ between sources ("Show Hint" in the instructor docs vs "Take Hint" in learner help), so the UI label has likely changed over time (inference). — [Coding exercise anatomy](http://instructor-support.datacamp.com/en/articles/2347523-coding-exercise-anatomy), [DataCamp isn't accepting my answer](https://support.datacamp.com/hc/en-us/articles/360001550654-DataCamp-isn-t-accepting-my-answer)
- AI: DataLab's assistant "Fix & Explain" feature (run broken code, review proposed changes, apply) appears in the "Introduction to DataLab" course; Practice workouts are LLM-generated with "instant feedback"; DataCamp's "AI tutor" page targets enterprise teams and does not describe in-exercise behavior. — [DataLab exercise page](https://campus.datacamp.com/courses/introduction-to-datalab/using-core-datalab-features?ex=10), [Practice article](https://support.datacamp.com/hc/en-us/articles/28562143877015), [DataCamp AI tutor page](https://www.datacamp.com/business/ai-tutor)
- Hint/solution requests are tracked as a difficulty signal: "the proportion of learners asking for hints and solutions". — [Online learning and pedagogy at DataCamp, 2020](https://www.datacamp.com/blog/online-learning-and-pedagogy-at-datacamp) [OLDER 2020]

#### Educative

- Sample lesson contains an "AI Powered" prompt widget that shows "5 Attempts Remaining" and "Reset". — [lesson page](https://www.educative.io/courses/learn-python/prompting-ai-as-your-coding-buddy) [PARAPHRASE]
- Course marketing mentions an "AI Code Mentor" ("Write better code with AI feedback, smart debugging, and 'Ask AI'"). — [course page](https://www.educative.io/courses/learn-python-3-from-scratch) [PARAPHRASE]; and a feature to "Select any text within any Educative course, and get an instant explanation". — [Educative collection page](https://www.educative.io/collection/10370001/520001) [SEARCH-SUMMARY]

#### Hyperskill / JetBrains Academy

- JetBrains Academy plugin [2025-06-02]: a "Get Hint" button gives a text explanation of a possible next step plus a code-diff preview inside the IDE; Python and Kotlin tasks in IDE-based Marketplace courses; hints "may occasionally be incomplete or inaccurate". — [JetBrains blog: AI hints in the plugin](https://blog.jetbrains.com/education/2025/06/02/ai-hints-plugin/)
- "Peek Solution" reveals the expected solution only after the task is solved (2023.6); after solving, learners can look at other learners' solutions (2024.5). — [JetBrains blog 2023-06-29](https://blog.jetbrains.com/education/2023/06/29/jetbrains-academy-plugin-2023-6-is-available/), [JetBrains blog 2024-05-30](https://blog.jetbrains.com/education/2024/05/30/jetbrains-academy-plugin-2024-5-is-available-2/) [OLDER; SEARCH-SUMMARY]
- Hyperskill offers "AI-powered hints"; free users limited, premium unlimited. — [Wikipedia: Hyperskill](https://en.wikipedia.org/wiki/Hyperskill) [secondary source; Hyperskill's own page not found]. The iOS app has a "See hint" button (v1.80, 2025-02-18, fixed it not responding). — [Hyperskill iOS app listing](https://apps.apple.com/us/app/hyperskill-learn-to-code/id1637230833)
- Theory pages carry "Comments", "Useful links" and "Show discussion" areas and a "Report a typo" link. — [Hyperskill theory step 50011](https://hyperskill.org/learn/step/50011/) [PARAPHRASE]

#### Exercism

- Instructions: each Task has a "Stuck? Reveal Hints" button that opens a modal of hints for that task (hints appear on request). — [InstructionsPanel.tsx](https://github.com/exercism/website/blob/main/app/javascript/components/editor/panels/InstructionsPanel.tsx), [concept exercise docs](https://exercism.org/docs/building/tracks/concept-exercises) [CODE]
- "Get help" tab: hints block ("Stuck? These hints will give you nudges to the right direction to get you unblocked. Use them wisely though - remember that wrestling with a problem is where the learning occurs!"), community help (Discord, Forum) and track-specific help; the footer button "Stuck? Get help" switches the right pane to the AI assistant tab. — [GetHelp strings](https://github.com/exercism/website/blob/main/app/javascript/i18n/en/components-editor-GetHelp.ts), [StuckButton.tsx](https://github.com/exercism/website/blob/main/app/javascript/components/editor/GetHelp/StuckButton.tsx) [CODE]
- AI assistant (Insiders): "Stuck? Ask your AI Assistant"; "Ask about your code, the tests, or the exercise. The assistant nudges you towards a solution rather than handing you the answer."; "You've reached your message limit"; Insiders get "Unlimited conversations on every exercise, on every track." — [AssistantChat strings](https://github.com/exercism/website/blob/main/app/javascript/i18n/en/components-editor-AssistantChat.ts) [CODE], [Exercism Insiders](https://exercism.org/insiders)
- A Feedback tab appears once an iteration exists (with automated feedback and mentoring panels in the code tree); mentoring requests need passing tests. — [Editor.tsx](https://github.com/exercism/website/blob/main/app/javascript/components/Editor.tsx), [GetHelp strings](https://github.com/exercism/website/blob/main/app/javascript/i18n/en/components-editor-GetHelp.ts) [CODE]

### Inferences

- Layering pattern: (1) automatic message at the point of failure, (2) hidden-by-default hint tied to the current task (Codecademy, DataCamp, Exercism per-task), (3) AI nudge in a side panel/chat or inline Explain, (4) full solution or human help last, often at a cost or only after an attempt.
- Guard rails recur: AI must be preceded by an attempt (freeCodeCamp requires running the check first), costs XP/items before completion (Boot.dev), has attempt/message/day limits (Educative, Exercism, freeCodeCamp), and is told to nudge not answer (Codecademy, Boots, Exercism, freeCodeCamp, JetBrains).
- The freeCodeCamp issues show the practical failure mode of AI hints (wrong or misleading hints on specific steps), reinforcing why the authored failing-test messages remain the first-line hint.
- Codecademy's hint rule ("show the syntax, no new material") and DataCamp's "~50% of the way" are the clearest published hint-size rules.

### Gaps

- DataCamp: the XP cost of a hint and any AI help in ordinary course exercises were not found in official learner-facing pages.
- Hyperskill: the in-browser hint/solution UI and rules are not documented in retrieved pages (only Wikipedia, app-store notes and JetBrains blogs).
- Educative: where the AI Code Mentor / Ask AI sits in the lesson UI is not documented in retrieved pages.
- freeCodeCamp: the numeric daily Socrates limit is not in the code I read (it comes from the server).
- Boot.dev: whether a non-AI hint button or solution viewer exists was not found.

## 6. How does each platform behave on mobile / narrow screens?

### Takeaway

Only freeCodeCamp documents (in code) a deliberate narrow-screen redesign of the step flow (tabs at <=767 px; for step challenges the instruction text is injected into the editor and the editor tab opens first). Boot.dev and Codecademy say lessons are usable on phones but admit typing code is hard; DataCamp and Hyperskill have apps with code editors; Exercism's web editor does not render the editor pane at or below the Tailwind `lg` width.

### Cited Findings

#### freeCodeCamp

- Mobile layout is chosen by `useMediaQuery('(max-width: 767px)')` (`MAX_MOBILE_WIDTH = 767`). — [misc.ts](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/config/misc.ts), [show.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/classic/show.tsx) [CODE]
- Mobile uses tabs: Instructions (omitted for step-based challenges), Code, Notes (multi-file with notes), Console, Preview; "Unlike the desktop layout the mobile version does not have an ActionRow" (a code comment); the initial tab is Code for step-based challenges (`hasEditableBoundaries`) and Instructions otherwise; the preview can be moved to a separate window; the lower jaw (check/help/reset buttons) is rendered below the tabs. — [mobile-layout.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/classic/mobile-layout.tsx) [CODE]
- On mobile, step instructions are rendered inside the Monaco editor as a "description" content widget in a view zone directly above the editable region, with a breadcrumb; an invisible content widget over the line numbers is added for touch users. — [editor.tsx](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/client/src/templates/Challenges/classic/editor.tsx) [CODE]

#### Codecademy

- [2024] "An improved mobile-friendly version of our interactive platform" lets learners work on courses and exercises from a phone or tablet. — [Codecademy blog, updated 2024-05-09](https://www.codecademy.com/resources/blog/new-learning-environment-platform-features) [PARAPHRASE]
- Authoring standard: web content should be responsive for various device sizes. — [Exercise Workspace Standards](https://curriculum-documentation.codecademy.com/exercises/exercise-workspace-standards/) [AUTHOR-DOC; PARAPHRASE]

#### Boot.dev

- [2025] "Opening a Boot.dev lesson on your phone is no longer a soul-crushing experience", while "there's only so much we can do about the very real pain of trying to write code on a phone." — [Boot.dev Beat, March 2025](https://www.boot.dev/blog/news/bootdev-beat-2025-03)
- [2026] "On mobile, you can now select both chapters and individual lessons without leaving the lesson view"; lesson audio controls now on mobile. — [Boot.dev Beat, July 2026](https://www.boot.dev/blog/news/bootdev-beat-2026-07)

#### DataCamp

- Mobile app (iPhone/Android): Practice workouts are available on desktop and mobile, including the app home page. — [DataCamp Practice article](https://support.datacamp.com/hc/en-us/articles/28562143877015) [2025-26]
- [OLDER 2020] A DataCamp blog says the app opens a full editor and starts a server so you can run real code, includes autocomplete, and that mobile courses are equivalent to official courses organised into shorter lessons. — [DataCamp mobile page](https://datacamp.com/mobile), [DataCamp mobile blog (es)](https://www.datacamp.com/es/blog/datacamp-for-mobile-mobile-coding-at-its-best) [SEARCH-SUMMARY]

#### Hyperskill / JetBrains Academy

- iOS app "Hyperskill: Learn to Code" (v1.80, 2025-02-18): description "Master coding on-the-go"; release notes mention a "See hint" button and, in 1.59, code completion in the app (suggesting an in-app editor); a 2022 review said practice problems then needed to be completable on mobile (may have changed); daily "Problem of the Day". — [App Store listing](https://apps.apple.com/us/app/hyperskill-learn-to-code/id1637230833) [PARAPHRASE]

#### Exercism

- In the shared `SplitPane`, the left pane (the code editor) is not rendered when `isBelowLgWidth` is true; `isBelowLgWidth` is `window.innerWidth <= lgBreakpoint` read from the Tailwind config; the config only extends `screens` with `max850` and `mxl`, so `lg` is Tailwind's default 1024 px (my inference). — [SplitPane.tsx](https://github.com/exercism/website/blob/main/app/javascript/components/common/SplitPane.tsx), [use-screen-size.ts](https://github.com/exercism/website/blob/main/app/javascript/hooks/use-screen-size.ts), [tailwind.config.js](https://github.com/exercism/website/blob/main/tailwind.config.js) [CODE]
- The editor docs and "solving exercises" docs make no statement about mobile. — [using the online editor](https://exercism.org/docs/using/solving-exercises/using-the-online-editor), [solving exercises](https://exercism.org/docs/using/solving-exercises)

### Inferences

- The step-by-step pattern adapts best when instruction and edit share one scroll surface (freeCodeCamp's in-editor description widget) instead of tab-switching between instructions and code.
- Platforms mostly admit mobile is for reading and light editing (Boot.dev quote); Exercism hides the editor entirely at <=1024 px (inferred), which would hit many tablets and small laptop windows.

### Gaps

- Educative mobile behavior; Codecademy's actual mobile layout (tabs vs stacked); Hyperskill app coding-challenge details; DataCamp's current mobile app capabilities (only a 2020 post and the Practice article).
- Exercism: whether the site shows a "desktop only" message below `lg` was not checked.

## 7. Published data or company posts on why they chose this structure; completion rates; learner feedback

### Takeaway

freeCodeCamp has the clearest public rationale (just-in-time instruction, "we were moving too fast", tight feedback loop) and DataCamp the clearest metrics (hint/solution rate used to tune exercises; video length set from edX research); Codecademy's published reasoning is about its AI assistant, not step size. No platform published completion rates tied to lesson granularity; the only cross-platform figure is a general MOOC study (median 12.6%).

### Cited Findings

#### freeCodeCamp

- [OLDER 2019-05-02] "a few projects have already been broken down into hundreds of steps that will guide people as they build them"; projects are built "one test at a time". — [freeCodeCamp forum: Update on the 7th Edition curriculum](https://forum.freecodecamp.org/t/update-on-the-7th-edition-freecodecamp-curriculum/274882)
- [OLDER 2021-12-27, Quincy Larson] Teach "just in time" with "only a few sentences of explanation at a time"; "Our original goal was to give people broad, rapid-fire exposure to key programming concepts."; "But a lot of feedback we received was that we were moving too fast."; "Most people seem to prefer to take things slower, and get a lot more practice with each of these technologies."; learners stay "in a tight feedback loop – with failing tests, error messages, and hints – the entire way through"; ~300 hours for most beginners; only the 5 certification projects are required for the certificate. — [freeCodeCamp news](https://www.freecodecamp.org/news/responsive-web-design-certification-redesigned/) [PARAPHRASE for the hours/requirements]
- [2025-12-02, date as shown to the fetch tool] The structure aims "to ensure that you truly understand the material before moving onto the next module"; each stage builds on the last. — [freeCodeCamp news](https://www.freecodecamp.org/news/freecodecamps-new-responsive-web-design-certification-is-now-live/) [PARAPHRASE]
- [2025-06-16] Curriculum update lists 50 lecture videos, "a dozen workshops and labs" and 3 review blocks. — [freeCodeCamp news: mid-2025 update](https://www.freecodecamp.org/news/learn-react-in-your-browser-freecodecamp-full-stack-curriculum-mid-2025-update/)
- [2026-03-31 / 2026-04-01] Learner feedback on the new text "Theory" sections: "A simple blog page doesn't teach and instill knowledge of tags, elements and the like"; a reply notes the older HTML curriculum "didn't have any lecture notes" and that workshops exist to practise the lessons. — [freeCodeCamp forum: Course Feedback](https://forum.freecodecamp.org/t/course-feedback/784386)
- [2026] The AI hint feature Socrates drew bug reports about wrong hints on specific steps (issues dated 2026-09-16 to 2026-10-01). — [issue #70552](https://github.com/freeCodeCamp/freeCodeCamp/issues/70552), [issue #70262](https://github.com/freeCodeCamp/freeCodeCamp/issues/70262)

#### Codecademy

- [2024-05-09] AI assistant rationale: wants learners to "engage with the material actively rather than simply receive answers" and to restore classroom-style back-and-forth; no outcome data. — [Behind the Build: AI Learning Assistant](https://www.codecademy.com/resources/blog/behind-the-build-ai-learning-assistant)
- [OLDER 2015] Redesign post lists minimizing cognitive overload as a lesson learned. — [Medium](https://medium.com/about-codecademy/redesigning-our-learning-environment-what-we-learned-a001fac0708f) [SEARCH-SUMMARY; page returned 403]
- Codecademy's public authoring docs carry quantitative standards (6-10 exercises, 3-5 min each, <250-word narrative), which are the platform's de facto stated design rationale. — [Lesson Standards](https://curriculum-documentation.codecademy.com/lessons/lesson-standards/), [Exercise Standards](https://curriculum-documentation.codecademy.com/exercises/exercise-standards/)

#### DataCamp

- [2020-04-06] Video time limit "is based on a research post by edX on optimal video length for student engagement"; longer videos "would spoil the flow in courses"; exercise difficulty is measured by "the proportion of learners asking for hints and solutions"; pacing of some courses was changed to "more gradually introduce new code". — [DataCamp: Online learning and pedagogy at DataCamp](https://www.datacamp.com/blog/online-learning-and-pedagogy-at-datacamp)
- Alternating video and interactive coding keeps learners motivated and less likely to drop out; hints first, solutions last (viewing solutions affects XP); in one example, after adding detail to the instructions the hint-request rate fell to 15%; time per exercise is tracked. — [DataCamp: What we learned from teaching 1M people data science](https://www.datacamp.com/zh/blog/what-we-learned-from-teaching-1m-people-data-science) [PARAPHRASE of a Chinese-language page; displayed date 2026-10-06 but content is a 1M-learner retrospective, original publication date unverified]
- Learner criticism summary: some users find exercises overly guided; counter-praise that activities make you take what you learned and implement it. — [G2 summary](https://www.g2.com/products/datacamp), [Trustpilot](https://uk.trustpilot.com/review/www.datacamp.com?page=5) [SEARCH-SUMMARY; anecdotal]

#### Boot.dev

- The platform iterates on mobile and quizzes publicly via monthly "Beat" posts (March 2025, June 2025, July 2026) but I found no post explaining lesson-size rationale. — [Boot.dev Beat, July 2026](https://www.boot.dev/blog/news/bootdev-beat-2026-07)
- Reviewer feedback: lessons and exercises are "quite guided", possibly boring for experienced developers. — [Trustpilot](https://ca.trustpilot.com/review/www.boot.dev) [SEARCH-SUMMARY; anecdotal]

#### Hyperskill / JetBrains Academy

- Stated rationale: "Reading or watching educational content without applying it right away has proved to be enjoyable but ineffective"; each theory piece is followed by practice. — [Hyperskill: how we teach](https://hyperskill.org/how-we-teach)
- Reviewer feedback (mostly 2023-2024): theory sometimes too general or insufficient for the practice tasks; buggy tests with thin feedback in some projects; the "lives" mechanic frustrating. — [Trustpilot reviews](https://nl.trustpilot.com/review/hyperskill.org?page=7) [SEARCH-SUMMARY; anecdotal]

#### Exercism

- The hints UI copy states the pedagogy: "remember that wrestling with a problem is where the learning occurs!" — [GetHelp strings](https://github.com/exercism/website/blob/main/app/javascript/i18n/en/components-editor-GetHelp.ts) [CODE]
- Exercism advertises "Jiki" as a separate platform for beginners, and Insiders get "Full Jiki Premium access"; I could not retrieve Jiki's lesson structure. — [AssistantChat strings](https://github.com/exercism/website/blob/main/app/javascript/i18n/en/components-editor-AssistantChat.ts) [CODE], [Exercism site pages](https://exercism.org/tracks/go/exercises) [SEARCH-SUMMARY]

#### Cross-platform completion data

- Jordan (2015), 221 MOOCs: completion 0.7%-52.1%, median 12.6%; longer courses tend to have lower completion and courses using only auto-graded assessment higher completion. Not coding-specific and from 2015. — [Jordan, IRRODL 2015](https://dx.doi.org/10.19173/irrodl.v16i3.2112) [SEARCH-SUMMARY]
- Claims such as "72% of Codecademy students never finished" and "22% freeCodeCamp full-certification completion" appeared only in secondary sources and could not be traced to the platforms; not used. — [72% claim (news mirror)](https://de-awani-web-portal-stg.eco.astro.com.my/berita-bisnes/72-codecademy-students-never-finished-42193?amp=1), [course-statistics listicle](https://www.skillademia.com/?p=38908) [SEARCH-SUMMARY; unverified]

### Inferences

- The strongest published justification for small steps is learner pace feedback ("moving too fast") plus a tight feedback loop (freeCodeCamp), and the strongest quantitative practice is instrumenting hint/solution-request rates per exercise to find unclear instructions (DataCamp).
- None of the platforms publishes evidence that smaller steps raise completion; the rationale is qualitative, so product decisions should rely on the authoring caps and the instrumentation approach rather than on completion benchmarks.
- Criticisms cluster in two opposite directions: too guided (Boot.dev, DataCamp) vs too little explanation or too much reading (freeCodeCamp Theory pages, Hyperskill theory too general), suggesting a balance point around short explanation per step with optional deeper reading.

### Gaps

- No platform-published completion/drop-off numbers by lesson size; DataCamp's 1M-learner post gives no completion rate.
- Codecademy's 2015 redesign post and the UX Collective analysis were unreadable (403).
- Boot.dev, Educative, Hyperskill and Exercism rationale posts for their lesson structure were not found.
- I could not verify the original date of the DataCamp "1M" retrospective.
- Live logged-in screens, screenshots and timing data were not available; every UI statement above is from text sources, source code, or fetch-tool paraphrases flagged as such.

# Paging vs. scrolling for long instructional content on screens: steps, steppers, progressive disclosure, orientation, layout and accessibility (research notes for a web lesson viewer)

Researched 2026-10-10 with web search and page fetches. Product context given by the requester: a web lesson viewer (instructions + code editor + live preview), used by beginners on phones and on wide desktops.

**Evidence tags used on every bullet**

- **[Study]** peer-reviewed paper, meta-analysis, or large analytics dataset.
- **[Vendor study]** original eyetracking or usability testing by NN/g, Baymard, or a small qualitative user test; method/sample often only partly disclosed.
- **[Guideline]** official design-system, standards or platform documentation (GOV.UK, USWDS, Apple HIG, Android/Material, W3C, MDN). Normative advice, usually without published data.
- **[Practice]** expert opinion or authoring guideline that cites no data (for example NN/g articles that report no study, Ubuntu tutorial guidelines).
- **[Secondary]** I saw the claim only in a search-result summary or a blog that reports it; I did not open the original. Treat as unverified.

**Access caveats.** Springer, PubMed, SAGE, Emerald, Columbia, Georgia State and University of Wollongong pages blocked automated fetching (403/redirect loops), and `m3.material.io` returned 404. Where a paper's abstract could not be opened, the bullet says so. Material 3 guidance was read through Android's developer documentation, which implements Material 3 canonical layouts and window size classes. The only Material stepper spec I could open is Material 1 (marked unmaintained by Google).

---

## 1. What do NN/g, Baymard, GOV.UK, Material, Apple HIG and similar sources say about scrolling vs. paging, progressive disclosure, wizards/steppers and progress indicators, and what are the trade-offs?

### Takeaway

Guidance converges on this: use a stepped (staged) flow for novices doing an ordered procedure whose steps interact little, with one "thing" per step; keep disclosure shallow (at most 2 levels); and do not force steps when learners must compare or alternate between interdependent parts. Controlled evidence that paging beats scrolling for comprehension exists but is modest and mixed (strongest for complex text and low working-memory readers), and it concerns reading expository text, not hands-on coding steps.

### Cited Findings

#### Progressive vs. staged disclosure (NN/g)

- Progressive disclosure "defers advanced or rarely used features to a secondary screen"; Nielsen asserts it "improves 3 of usability's 5 components: learnability, efficiency of use, and error rate"; "designs that go beyond 2 disclosure levels typically have low usability." The 2006 article reports no dataset. [Practice] — [NN/g, Progressive Disclosure (Nielsen, 3 Dec 2006)](https://www.nngroup.com/articles/progressive-disclosure/)
- Same article separates **staged disclosure** (users "step through a linear sequence"; "Wizards are the classic example"; aims at simplicity because each step's purpose is clear) from progressive disclosure (hierarchical navigation, aims at learnability). Staged disclosure works best when task steps have little interaction with each other and is problematic when users must alternate between interdependent steps. [Practice] — [NN/g, Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)

#### Wizards (NN/g)

- A wizard is "a step-by-step process that allows users to input information in a prescribed order." Use for "novice users or infrequent processes"; avoid for repeated or expert use (offer a faster alternative). [Practice] — [NN/g, Wizards: Definition and Design Recommendations (Budiu, 25 Jun 2017)](https://www.nngroup.com/articles/wizards/)
- Listed benefits: users feel less overwhelmed, less cognitive effort, fewer mistakes, more screen space per step. Listed drawbacks: higher interaction cost (more clicks); hard to transfer or compare information across steps; "not gracefully interruptible"; may block other parts of the app (especially modal wizards); limits user control and creativity. [Practice] — [NN/g, Wizards](https://www.nngroup.com/articles/wizards/)
- Recommendations: show the process (list or diagram of steps with the current step highlighted, and say how many steps there are); enforce sequential order; use specific button labels ("Generic labels such as Next and Previous have weak information scent"); let users exit midway, save state and resume later; keep each step self-sufficient; put help beside the wizard, not over it; reuse earlier selections as defaults. The article gives no step-count limit and no progress-indicator format beyond a step list/diagram. [Practice] — [NN/g, Wizards](https://www.nngroup.com/articles/wizards/)

#### "One thing per page" and related patterns (GOV.UK)

- Service Manual: "Start by splitting the form across multiple pages with each page containing just one thing"; one thing = a piece of information you tell the user, a decision, or a question. Stated user benefits: understand what is asked, focus, find their way through an unfamiliar process, use it on a mobile device, recover from errors. Stated team benefits: auto-save answers, per-question analytics, handle branching and loops. No research is cited on the page; "User research will tell you when you can merge pages together." [Guideline] — [GOV.UK Service Manual: Form structure](https://www.gov.uk/service-manual/design/form-structure)
- Design System: "Asking just one question per question page helps users understand what you're asking them to do"; grouping related questions is acceptable when research supports it (example: an internal service where users "need to repeat and switch between tasks quickly"); always include a Back link; "do not break the browser back button" (it should return the user to the previous page "in the state they last saw it"). [Guideline] — [GOV.UK Design System: Question pages](https://design-system.service.gov.uk/patterns/question-pages/)
- Pagination component is for content split across pages (for example multi-page guides); the "block" style shows previous/next links with the neighbouring page titles; "Do not use this Pagination component for linear journeys – for example, where you're asking the user to complete a form" (use a Continue button and Back link); avoid infinite scroll that auto-loads content near the bottom of the page. [Guideline] — [GOV.UK Design System: Pagination](https://design-system.service.gov.uk/components/pagination/)
- Step by step navigation is for journeys "that have a specific start and end point", involve several pieces of guidance or transactions and "benefit from tasks being completed in a specific order"; not for read-only guidance or when there is no logical order. Steps are numbered sections the user expands; content pages show them in a right-hand sidebar. GDS says it "ran 8 rounds of research" (not published on the page); the pattern is flagged "for use in your prototype only". [Guideline] — [GOV.UK Design System: Step by step navigation](https://design-system.service.gov.uk/patterns/step-by-step-navigation/)
- Task list ("Complete multiple tasks"): "Only use a complete multiple tasks page for longer transactions"; "Try to simplify the transaction before you use" it; "Where possible, allow users to complete tasks in any order"; "Always allow users to go back into a task to change their answer." [Guideline] — [GOV.UK Design System: Complete multiple tasks](https://design-system.service.gov.uk/patterns/complete-multiple-tasks/)

#### Steppers and page controls (Material, USWDS, Apple)

- Material 1 stepper spec (page states Material 1 is no longer maintained): "Steppers display progress through a sequence of logical and numbered steps"; use when one field determines a later field; "Avoid using steppers to break up sections in a short form, or multiple times on one page"; no steppers inside steppers; "Vertical steppers are designed for narrow screen sizes. They are ideal for mobile"; linear steppers require completing a step to move on, non-linear ones allow entering at any point; editable vs non-editable steps; optional steps must be marked as optional. [Guideline] — [Material Design 1: Steppers](https://m1.material.io/components/steppers.html)
- USWDS step indicator: use "when the user is working through a form or process that will span several different pages"; "If a form or process has fewer than three sections, don't use a step indicator"; not appropriate for nonlinear processes or when the number of steps might change with user input; it should complement back/next navigation rather than replace it. USWDS gives no maximum step count. [Guideline] — [USWDS: Step indicator](https://designsystem.digital.gov/components/step-indicator/)
- Apple HIG page controls (dots): only for movement between an ordered list of pages; "Page controls don't represent hierarchical or nonsequential page relationships. For more complex navigation, consider using a sidebar or split view instead"; "More than about 10 dots are hard to count at a glance" (for more peer pages, consider a grid so people can navigate in any order). Text read from the HIG JSON endpoint `https://developer.apple.com/tutorials/data/design/human-interface-guidelines/page-controls.json`. [Guideline] — [Apple HIG: Page controls](https://developer.apple.com/design/human-interface-guidelines/page-controls)

#### Tabs, accordions, carousels (NN/g)

- Tabs show one panel at a time, so "users must repeatedly switch between tabs to compare or reference information"; "The fewer tabs, the better"; labels 1-2 words; keep the tab list above the panel because "Vertical and bottom list arrangements will cause users to overlook the tabs"; "Accordions are particularly useful on mobile devices", while on desktop tabs are often preferable because closed accordions can make a page "seem too empty". [Practice] — [NN/g, Tabs, Used Right (Sunwall, 2 Aug 2024; update of Nielsen 2007)](https://www.nngroup.com/articles/tabs-used-right/)
- Carousels: users "often immediately scroll past these large images" so later frames get missed; include 5 or fewer frames; "Dots are a particularly poor cue on mobile devices"; "Do not auto-forward on mobile devices"; users struggle to remember which topics they have seen. [Vendor study / Practice] — [NN/g, Carousel Usability (Pernice, 14 Sep 2013)](https://www.nngroup.com/articles/designing-effective-carousels/)

#### Baymard (multi-step checkout flows; transferable to any stepped flow)

- Progress indicator "must be a 1:1 map of the checkout process" (guideline #611; grouping or hiding steps disorients users); "make past steps clickable, as users naturally attempt to use indicators for backward navigation" (#613); "The goal of checkout architecture is to reduce perceived effort, not just the number of steps"; co-founder Jamie Holst: "Sites with a non-linear checkout process left several of the test participants confused and intimidated." Sample sizes not given on the page. [Vendor study] — [Baymard, Checkout UX Guide](https://baymard.com/learn/checkout-flow-ux-optimization)
- Accordion-style multi-step flows should collapse completed steps into summaries: "participants routinely scanned the summaries of their prior steps"; summaries "enhance users' sense of progression"; most users perceive an accordion checkout as a multistep process; users expect the browser Back button to return to the previously viewed step even if the page did not reload (use `history.pushState()`), and some feared Back would erase their data. No n given. [Vendor study] — [Baymard, Always Collapse Completed Accordion Checkout Steps into Summaries (27 Sep 2023)](https://baymard.com/blog/accordion-checkout-usability)

#### Empirical comparisons of paging vs. scrolling, and segmenting

- Sanchez & Wiley (2009, _Human Factors_ 51(5):730-738), two studies: "a scrolling format reduced understanding of complex topics on web pages," with the effect strongest for readers with lower working-memory capacity (abstract only; sample sizes and comparison format not in the record I could open). [Study] — [Europe PMC record for PMID 20196297](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:20196297%20AND%20SRC:MED&resultType=core&format=json) (PubMed: https://pubmed.ncbi.nlm.nih.gov/20196297/). Press coverage adds two groups of 20 students writing essays and the explanation that location is harder to track in scrolling text than in print-like pages. [Secondary] — [Chronicle of Higher Education](https://chronicle.com/blogs/wiredcampus/students-retain-information-in-print-like-formats-better/22088)
- Haverkamp, Bråten, Latini & Salmerón (2022, _Reading and Writing_): Norwegian university students read informational text on smartphone vs tablet, scrolling vs paging. Reported "a tendency for paging to yield better integrated understanding" and more strategic backtracking when paging; scrolling on a tablet gave a more positive reading experience than paging on a tablet or scrolling on a smartphone. Abstract-level only; sample size and effect sizes not retrieved. [Study] — [Semantic Scholar record](https://api.semanticscholar.org/graph/v1/paper/DOI:10.1007/s11145-022-10328-9?fields=title,abstract,year,authors,venue) (DOI: https://doi.org/10.1007/s11145-022-10328-9)
- A 2024 Radboud University thesis reportedly found no significant paging/scrolling difference (language proficiency affected memory). [Secondary] — [Radboud thesis page, from search results](https://theses.ubn.ru.nl/items/0a743d50-456a-4f69-b95f-4ee85d8bbe3c)
- Dyson & Kipping (1998, _Visible Language_ 32(2)): in two screen-reading experiments, "when scrolling, people adopted various reading patterns which influenced reading rate"; results could not be predicted from print legibility research. [Study; abstract only] — [Visible Language record](https://journals.uc.edu/index.php/vl/article/view/5671)
- Segmenting principle: "people learn more deeply when a multimedia message is presented in learner-paced segments rather than as a continuous unit"; "supported in 10 out of 10 experimental tests, yielding a median effect size of 0.79" (Mayer & Pilegard 2014 handbook chapter). The evidence is for narrated multimedia lessons, not text or coding. [Study] — [Cambridge Handbook of Multimedia Learning chapter](https://www.cambridge.org/core/books/cambridge-handbook-of-multimedia-learning/principles-for-managing-essential-processing-in-multimedia-learning-segmenting-pretraining-and-modality-principles/DD24C2F48B9B1277CE59F78276110258). The original Mayer & Chandler (2001) test used a 140-second lightning animation, whole vs 16 short segments advanced by a CONTINUE button, with better transfer for the segmented group. [Secondary] — [Cambridge, Segmenting principle chapter, from search results](https://cambridge.org/core/books/multimedia-learning/segmenting-principle/37240877DDA0362355ADB39936027982)

#### Hidden-content trade-offs stated by the sources

- Wizards: hard to compare or transfer information across steps — [NN/g, Wizards](https://www.nngroup.com/articles/wizards/). Tabs: repeated switching to compare — [NN/g, Tabs, Used Right](https://www.nngroup.com/articles/tabs-used-right/). Bottom sheets: can hide relevant background content, and using them for page-like flows "will break longstanding conventions of how users can navigate from page to page" — [NN/g, Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/). Scrolling: attention falls sharply after the first screenfuls, but people "will scroll if they have a reason to do it" — [NN/g, Scrolling and Attention](https://www.nngroup.com/articles/scrolling-and-attention/). [Practice / Vendor study]

### Inferences

**A. Decision rule: when a lesson should be steps vs. a scrolling page** (my synthesis; evidence is guideline-level plus modest reading studies)

| Signal         | Favors a sequence of steps                                                                                                                                                        | Favors one scrolling page                                                                  |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Dependency     | Each step builds on the previous result (code accumulates); steps interact little in the sense that the learner does not need to revisit earlier text while doing the current one | Sections are interdependent or learners flip back and forth; reference or concept material |
| Learner        | Novice, first pass, unfamiliar tooling (NN/g wizards; GOV.UK "unfamiliar process")                                                                                                | Expert, revisiting, skimming for one fact (wizards "avoid for repeated use")               |
| Content        | A procedure with a checkable outcome per step; complex or unfamiliar material (Sanchez & Wiley, segmenting)                                                                       | Overviews, glossaries, comparisons, API-style reference                                    |
| Back-reference | Step is self-sufficient (NN/g)                                                                                                                                                    | Learners must compare or look back (wizard, tab and sheet drawbacks)                       |
| Screen         | Small screens (more space per step; one pane at a time)                                                                                                                           | Wide screens where an outline can stay visible                                             |
| Product needs  | Save/resume, per-step checks and analytics, tutor context per step (GOV.UK team benefits)                                                                                         | Print, in-page find, linear read-through                                                   |

**B. Recommended hybrid** (consistent with GOV.UK step-by-step navigation, Baymard's summaries of completed steps, and NN/g's "at most 2 disclosure levels"): a lesson is one document made of authored steps. One step is active (full detail, large); completed steps collapse to one-line summaries; upcoming steps show title only. Provide a "show whole lesson" (all steps expanded) view for revisiting and scanning. Each step has its own URL. No auto-advance, no scroll-to-advance (GOV.UK says avoid infinite scroll auto-loading).
**C. Avoid** carousel/dot-swipe metaphors for lesson steps (NN/g: later frames missed, dots poor on mobile, hard to remember what was seen) and avoid nesting disclosure deeper than step -> optional hint/detail.
**D. Evidence strength.** Weak-to-moderate. No study I found tests stepped vs scrolling for hands-on coding lessons; rules above extend guidelines and reading/learning studies by analogy.

### Gaps

- No controlled study comparing stepped vs scrolling layouts for programming or other hands-on tutorials was found; the paging-vs-scrolling comprehension studies use short expository texts and mostly university students.
- Full text, sample sizes and effect sizes for Sanchez & Wiley (2009) and Haverkamp et al. (2022) could not be opened (publisher blocks); the null-result 2024 thesis was seen only in a search snippet.
- NN/g article on pagination vs single page for article-length content: the search returned no NN/g page; only forum opinions (not used).
- NN/g Wizards gives no step-count guidance; Material 3 stepper guidance was not found (only the unmaintained Material 1 spec opened); Apple HIG pages read were Progress indicators, Page controls, Sheets and Split views only (not Onboarding or Scroll views).
- Baymard's own sample sizes and methodology are not stated on the pages read.

---

## 2. How do people read instructional text on screens (F-pattern, layer-cake scanning, chunking, headings, line length, text density), and what is known about attention and content length on mobile vs. desktop?

### Takeaway

On screens people mostly scan; the most effective scanning pattern is layer-cake (fixating on headings and subheadings), and committed readers read most content words. Chunk text with clear headings and lists, keep lines around 50-75 characters, and prefer short, prioritised text. Mobile reading comprehension is now about equal to desktop in NN/g testing (hard text is read more slowly on phones), and motivated readers do spend extra time on long content on phones, so step length should be set by chunking and learner motivation rather than by device.

### Cited Findings

#### Scanning patterns and how much is read

- NN/g eyetracking review (Pernice, 25 Aug 2019): the **F-pattern** shows up when text lacks subheadings and bullets (attention to line starts and top of page); the **spotted pattern** is fixation on words that stand out (links, bold, numbers); the **layer-cake pattern** is "fixations placed mostly on the page's headings and subheadings" and is "by far the most effective way in which users can scan pages"; the **commitment pattern** (reading all or most content words) "usually leads to the best comprehension, even though it is the most time consuming" and occurs when users are highly motivated; "Most users will read very little from a wall of text." [Vendor study] — [NN/g, Text Scanning Patterns: Eyetracking Evidence](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)
- Nielsen (5 May 2008), re-analysing Weinreich et al. (25 users, 2005; 45,237 page views after filtering; above-average, partly university-employed participants): "users have time to read at most 28% of the words during an average visit; 20% is more likely"; extra visit time is only "4.4 seconds more for each additional 100 words" (about 18% of added words); "users read half the information only on those pages with 111 words or less"; formulas fit pages of 30-1,250 words. General web pages, not lessons. [Study (secondary analysis)] — [NN/g, How Little Do Users Read?](https://www.nngroup.com/articles/how-little-do-users-read/)
- NN/g (Fessenden, 15 Apr 2018): 120 participants, over 130,000 fixations, 1920x1080 screens, general sites (news, e-commerce, SERPs): 57% of viewing time above the fold (80% in 2010), 74% in the first two screenfuls, 81% in the first three; "the pattern of a sharp decrease in attention following the fold remains the same in 2018 as in 2010"; "people will scroll if they have a reason to do it"; add signifiers such as cut-off text to show there is more below. No mobile-specific data in the article. [Vendor study] — [NN/g, Scrolling and Attention](https://www.nngroup.com/articles/scrolling-and-attention/)
- Liu (2005, _Journal of Documentation_ 61(6):700-712; survey and analysis): "With an increasing amount of time spent reading electronic documents, a screen-based reading behavior is emerging"; "Decreasing sustained attention is also noted." [Study] — [Crossref record](https://api.crossref.org/works/10.1108/00220410510632040). The abstract (as quoted in a search snippet) characterises screen reading as more browsing and scanning, keyword spotting, one-time reading, non-linear reading and more selective reading, with little annotation. [Secondary] — [Emerald DOI page, from search results](https://www.emeraldinsight.com/doi/10.1108/00220410510632040)
- Delgado, Vargas, Ackerman & Salmerón (2018, _Educational Research Review_ 25:23-38), meta-analysis of 54 studies and 171,055 participants: paper beat screen on comprehension (Hedges' g = -0.21); the advantage "increased in time-constrained reading compared to self-paced reading," held for informational (not narrative-only) texts, and grew over publication years. [Study] — [Haifa CRIS record](https://cris.haifa.ac.il/en/publications/dont-throw-away-your-printed-books-a-meta-analysis-on-the-effects/)

#### Chunking, headings, line length, density

- NN/g (Moran, 20 Mar 2016): chunking = "breaking up content into small, distinct units of information"; "Don't ask your users to hold more than a few pieces of information in their short-term memory at once"; other researchers put capacity "anywhere from three to six" chunks, and Miller's "7" is often misread as a hard limit. Text guidelines: short paragraphs with white space, lines of roughly 50-75 characters, clear visual hierarchy, headings that contrast with body text, highlighted keywords, bulleted or numbered lists, a short summary paragraph for longer sections. [Practice] — [NN/g, Chunking](https://www.nngroup.com/articles/chunking/)
- Baymard: "the optimal line length for body text is 50-75 characters" (Ruder: 50-60); WCAG 1.4.8 asks for 80 or fewer characters per line; CSS `max-width` around 70ch or 34em; users "get fatigued" by 100+ character lines and some leave; too-short lines make the eye "travel back too often"; in portrait on phones line length is rarely an issue, but it can become one in landscape. Evidence base is Ruder plus unspecified Baymard testing. [Vendor study / Practice] — [Baymard, Readability: The Optimal Line Length](https://baymard.com/blog/line-length-readability)
- Dyson & Kipping (1998): 100-character lines were read faster than 25-character lines with the same comprehension; 55 characters per line was judged easiest; people's ease ratings did not correlate with their performance. [Study; abstract only] — [Visible Language record](https://journals.uc.edu/index.php/vl/article/view/5671)

#### Mobile vs. desktop

- NN/g (Moran, 11 Dec 2016): four studies (10, 30, 40 and 206 participants; 1,629 article-and-quiz cases); easy articles about 404 words (8th-grade level), hard about 988 words (12th-grade). Mobile comprehension scores were about 3 percentage points higher than on a computer (95% CI 1-5; p = 0.0006), statistically significant but described as not practically significant; hard articles lowered scores; in the in-person study participants spent about 30 ms more per word on hard passages on phones. The earlier 2010 study had attributed lower mobile comprehension to the small screen showing less text at once (higher working-memory load). The article still recommends brevity and prioritisation, notes "Short, easy passages were faster to read, regardless of the device," and advises testing high-complexity material yourself. [Vendor study] — [NN/g mobile content article (Moran, 11 Dec 2016)](https://www.nngroup.com/articles/mobile-content/)
- Pew Research Center (5 May 2016): 117 million cellphone interactions with 74,840 articles from 30 news sites (September 2015): mean engaged time 123 s for long-form (1,000+ words) vs 57 s for short-form (101-999 words); engaged time stops after 5.5 s inactivity, so reading time is understated; "engagement can expand to meet the demands of a more in-depth piece." No desktop comparison in the report. [Study (analytics)] — [Pew, Long-form reading shows signs of life in our mobile news world](https://www.pewresearch.org/journalism/2016/05/05/long-form-reading-shows-signs-of-life-in-our-mobile-news-world/)
- Haverkamp et al. (2022): scrolling on a smartphone gave a less positive reading experience than scrolling on a tablet (see Q1). [Study; abstract only] — [Semantic Scholar record](https://api.semanticscholar.org/graph/v1/paper/DOI:10.1007/s11145-022-10328-9?fields=title,abstract,year,authors,venue)

### Inferences

- **Write each step as a layer-cake document.** Descriptive heading per step; two or three sub-headings or bold lead-ins inside any longer step; action sentence first; lists for sequences. This is what survives scanning (layer-cake) while still serving the committed reader (commitment pattern).
- **Do not over-read the "20% read" and "57% above the fold" numbers.** They come from casual web visitors; learners following a lesson are closer to the "highly motivated" commitment condition. They are a warning about walls of text, not a prediction of lesson reading.
- **Prose width:** cap at roughly 65-75 characters (about 34em/70ch) at every window width; use extra width on large screens for the outline, code and preview, not for longer lines. Code blocks may be wider but should not force the prose to scroll horizontally.
- **Length per step is a design choice, not a device rule.** Evidence supports brevity and prioritisation (Nielsen 2008; Moran 2016) and shows phone readers will read long content when it is worthwhile (Pew). A working heuristic (mine, not evidence-based): roughly 100-200 words of prose per step, plus one code change and one expected result; push optional depth into a single "More detail" disclosure level.
- **Because screen reading skews to scanning and the paper advantage grows under time pressure (Liu; Delgado),** pair reading with active tasks (predict the output, run and compare) rather than relying on text alone. This is a weak inference.

### Gaps

- No eyetracking or comprehension study of tutorials that interleave prose and code blocks was found.
- NN/g's 2018 scroll study has no mobile data; no source found for scroll depth or attention on phones for instructional pages.
- No evidence found on the best number of words per lesson step; any number above is a heuristic.
- The original 2010 NN/g mobile comprehension study was not opened; its findings are known only through the 2016 update.
- Dyson & Haselgrove (2001) on 55-character lines was seen only in secondary summaries and is not used.

---

## 3. What is the evidence on progress indicators and the goal-gradient effect, and on step counts that feel manageable?

### Takeaway

The goal-gradient and endowed-progress effects are well documented for reward programs, but randomized evidence on progress indicators in task flows is mixed: in a 32-experiment survey meta-analysis, constant indicators did not reduce drop-off on average, fast-to-slow indicators helped and slow-to-fast ones hurt, and GOV.UK saw no change in completion when it removed an indicator most users never noticed. There is no empirically validated ideal step count; conventions cluster at 3+ steps for a stepper, 5 or fewer carousel frames, about 10 dots at most, and tutorial steps of 5-10 minutes within 15-30 minute guides.

### Cited Findings

#### Goal-gradient and endowed progress

- Kivetz, Urminsky & Zheng (2006, _Journal of Marketing Research_ 43(1):39-58): reported that effort rises as people approach a reward. Coffee-card customers bought more often as they neared a free drink; song raters visited more often and persisted longer near the reward; customers with a 12-stamp card including two bonus stamps finished the 10 required purchases faster than those with a plain 10-stamp card; they propose a goal-distance model in which effort depends on the share of the original distance remaining. [Study; Secondary because I could not open the abstract and read it through a search summary of the Columbia page] — [Columbia Business School research page](https://business.columbia.edu/faculty/research/goal-gradient-hypothesis-resurrected-purchase-acceleration-illusionary-goal) (DOI: https://doi.org/10.1509/jmkr.43.1.39)
- Nunes & Drèze (2006, _Journal of Consumer Research_ 32(4):504-512), abstract: "people provided with artificial advancement toward a goal exhibit greater persistence toward reaching the goal"; converting an eight-step task into a 10-step task with two steps already complete reframes it "as one that has been undertaken and incomplete rather than not yet begun"; this "increases the likelihood of task completion and decreases completion time"; the effect depends on perceptions of task completion rather than a wish to avoid wasting endowed progress. [Study] — [RePEc abstract](https://ideas.repec.org/a/oup/jconrs/v32y2006i4p504-512.html)

#### Do progress indicators raise completion?

- Villar, Callegaro & Yang (2013, _Social Science Computer Review_ 31(6):744-762), meta-analysis of 32 randomized experiments: constant progress indicators did not significantly reduce drop-off overall; fast-to-slow indicators reduced it; slow-to-fast indicators increased it; where a small incentive was promised, a constant indicator increased drop-off; the authors call the common belief that indicators reduce drop-off "questionable." [Study] — [Google Research page](https://research.google/pubs/where-am-i-a-meta-analysis-of-experiments-on-the-effects-of-progress-indicators-for-web-surveys/); also [City Research Online](https://openaccess.city.ac.uk/id/eprint/14427/)
- Within that literature, Conrad et al. (2010) found slow early feedback produced more break-offs and a more negative experience than fast early feedback; a commentary adds that effects were not uniform and that longer questionnaires and early difficult questions may worsen the negative effect. [Secondary] — [Sound Rocket commentary](https://soundrocket.com/web-survey-progress-indicators-quality-implications/)
- GOV.UK Carer's Allowance: user research found "the progress indicator we had designed wasn't being seen by most users"; those who noticed it were confused or intimidated; after removal "completion rates stayed exactly the same" and time to completion was unaffected. It was not an A/B test and the post gives no figures; a comment says over 5,000 claims arrived in almost two weeks after the change. The Design System links this as removal of a "12-step progress indicator" (the 12-step detail is not in the post itself). [Practice / observational] — [GOV.UK Design Notes, "Do less - Problems as shared spaces" (Holliday, 7 Jul 2014)](https://designnotes.blog.gov.uk/2014/07/07/do-less-problems-as-shared-spaces/); [GOV.UK Design System: Question pages](https://design-system.service.gov.uk/patterns/question-pages/)
- GOV.UK advice: "Start by testing your form without a progress indicator to see if it's simple enough that users do not need one"; if needed use a simple "Question 3 of 9"; "Only include the total number of questions if you can do so reliably"; indicators that list every question and allow navigation are "often not noticed," "take up lots of space," "do not scale well on small screens" and make conditional sections hard. [Guideline] — [GOV.UK Design System: Question pages](https://design-system.service.gov.uk/patterns/question-pages/)
- Apple HIG (operation progress, not lessons): be accurate; "Consider evening out the pace of advancement"; "Showing 90 percent completion in five seconds and the last 10 percent in 5 minutes can make people wonder if your app is still working and can even feel deceptive"; keep indicators moving and in a consistent location; use determinate indicators when possible. Text read from `https://developer.apple.com/tutorials/data/design/human-interface-guidelines/progress-indicators.json`. [Guideline] — [Apple HIG: Progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators)
- Baymard: the indicator should be a 1:1 map of the real steps; "The goal of checkout architecture is to reduce perceived effort, not just the number of steps" (average checkout has 19.9 form elements; an optimised flow can have as few as 12). [Vendor study] — [Baymard, Checkout UX Guide](https://baymard.com/learn/checkout-flow-ux-optimization)

#### Step counts and sizes

- Material 1 (mobile steppers): show step text; use dots "when the number of steps is small"; use a progress bar "when there are many steps, or if there are steps that need to be inserted during the process." [Guideline] — [Material Design 1: Steppers](https://m1.material.io/components/steppers.html)
- USWDS: do not use a step indicator for fewer than three sections; no maximum stated; avoid when the step count might change. [Guideline] — [USWDS: Step indicator](https://designsystem.digital.gov/components/step-indicator/)
- Apple HIG: "More than about 10 dots are hard to count at a glance." [Guideline] — [Apple HIG: Page controls](https://developer.apple.com/design/human-interface-guidelines/page-controls)
- NN/g: "Include 5 or fewer frames within the carousel"; swiping through many is tiring on mobile. [Vendor study / Practice] — [NN/g, Carousel Usability](https://www.nngroup.com/articles/designing-effective-carousels/)
- NN/g: short-term memory holds "anywhere from three to six" chunks according to some researchers. [Practice] — [NN/g, Chunking](https://www.nngroup.com/articles/chunking/)
- Ubuntu tutorial guidelines: "An estimated 60 minutes for a guide is an absolute maximum. Most guides should be in the range of 15 - 30 minutes"; "On average, 5 to 10 minutes is more than enough for a single step"; each step "practical and results in user-visible progress"; split long guides into guides with "a distinct objective"; first step is an overview with "What you'll learn" and "What you'll need"; provide code "checkpoints" at the start of a step so resuming readers can catch up. [Practice] — [Ubuntu tutorial guidelines](https://ubuntu.com/tutorials/guidelines)
- A Google Blockly codelab guide is reported (search snippet only) to say a codelab can have more than ten steps and that approaching twenty is a reason to split it into two. [Secondary] — [Blockly: Write a codelab](https://developers.google.com/blockly/guides/contribute/samples/write_a_codelab)
- Subgoal labels: learners who got subgoal labels in both expository text and worked examples solved novel programming problems better than those who did not (Margulieux & Catrambone 2016, _Learning and Instruction_). Abstract-level via search snippet. [Study; Secondary] — [Georgia State ScholarWorks listing](https://scholarworks.gsu.edu/items/80aa2cc7-cce3-4d9f-8b7c-c6e21bd3cb58)

### Inferences

- **Do not rely on a progress bar to motivate; rely on the first minutes of the lesson.** Randomized evidence (Villar) and GOV.UK's removal case show no average completion benefit. Keep the indicator minimal ("Step 3 of 7" plus a thin bar) and treat it as orientation, not persuasion.
- **If you show progress, make it honest and front-loaded.** Fast-to-slow progress helped and slow-to-fast hurt (Villar); Apple warns that an uneven bar feels deceptive. Practical consequences: make early steps quick wins; split any step that is far bigger than its neighbours; avoid stalling at "90%".
- **Use endowed progress only when truthful.** Counting a trivial but real first action (for example "open the starter project") as step 1 matches the endowed-progress mechanism (Nunes & Drèze) without inventing progress.
- **Step-count heuristics (conventions, not experiments):** at least 3 steps for any stepper; about 5-9 steps per 15-30 minute lesson; each step roughly 3-10 minutes; switch from dots to a bar or step list beyond roughly 7-10 steps; consider splitting a lesson beyond about 12-20 steps. Name each step by its subgoal (Margulieux & Catrambone) so the step list doubles as a lesson outline.
- **Mind variable step counts.** USWDS and GOV.UK both warn against totals that change; if a lesson has optional or branching steps, show "Step 3" (no total) or label optional steps (Material 1), or use the WAI `<progress>` approximation.

### Gaps

- No study of progress indicators in learning or tutorial step flows; evidence comes from surveys, loyalty cards and checkouts.
- The widely quoted car-wash figures (34% vs 19% completion) for Nunes & Drèze were only in secondary summaries, so they are not cited.
- No research-backed "ideal" number of steps; the Expert Beacon claim that Google data shows codelabs of 30 minutes or less have the highest engagement could not be verified and is not used.
- NN/g's microlearning article (attempted URL) returned 404, so no NN/g data on lesson-unit length was obtained.
- Kivetz et al. abstract could not be opened directly.

---

## 4. What patterns keep orientation in a step-based flow (step list, breadcrumbs, "Step 3 of 7", going back, saving position/resume)?

### Takeaway

Sources agree on four things: a visible position cue ("Step X of N") repeated in the page heading and the document title; a step list that maps one-to-one to the real steps and lets people revisit completed steps; predictable Back/Previous/Next that respect browser history and keep entered work; and save/resume. Baymard's testing and GOV.UK's research-led patterns are the strongest empirical support; most of the rest is guideline-level.

### Cited Findings

- NN/g: communicate the process by "listing or diagramming the steps and highlighting the current one," say how many steps there are, use descriptive Next/Previous labels ("weak information scent" otherwise), and "Allow users to exit the wizard midway and save state. Allow them to resume the process at a later time." [Practice] — [NN/g, Wizards](https://www.nngroup.com/articles/wizards/)
- W3C WAI multi-page forms tutorial: the first step should state how many steps follow and each step should show progress; put progress at the start of the page title (example "Step 2 of 4: Shipping Address – Complete Purchase – Galactic Teddy Bears Shop"); put it in the main heading too (`<h1>Shipping Address (Step 2 of 4)</h1>`); when the number of steps depends on input, use `<progress max="7" value="2">(Step 2 of circa 7)</progress>`; build the step indicator as an ordered list with visually hidden text for current and completed steps; link completed steps "so the user can review them"; data already entered in the current step "should be saved" when the user navigates to a completed step. [Guideline] — [W3C WAI, Multi-page Forms](https://www.w3.org/WAI/tutorials/forms/multi-page/)
- GOV.UK: simple "Question 3 of 9" counter when an indicator is needed; show a higher-level section as a caption above the heading ("About you"); "Do not use the same page heading across multiple pages"; headings relate to the information asked on that page; always include a Back link and do not break the browser Back button. [Guideline] — [GOV.UK Design System: Question pages](https://design-system.service.gov.uk/patterns/question-pages/)
- GOV.UK Pagination "block" shows previous/next links with the neighbouring page titles and recommends "Show the page number in the page `<title>`." [Guideline] — [GOV.UK Design System: Pagination](https://design-system.service.gov.uk/components/pagination/)
- GOV.UK task list: show the list "at the start of the transaction" and at the start of each returning session; start with the fewest statuses (usually "Completed" and "Incomplete"; add "In progress" or "Not yet started" only if research shows users need them); let people complete tasks in any order where possible; always let them go back into a task. [Guideline] — [GOV.UK Design System: Complete multiple tasks](https://design-system.service.gov.uk/patterns/complete-multiple-tasks/)
- GOV.UK step-by-step navigation: numbered, expandable sections, shown in a sidebar on content pages; "Users get frustrated looping between step by steps"; the step number should be read out to screen reader users; the pattern's own header is rarely used by users. [Guideline] — [GOV.UK Design System: Step by step navigation](https://design-system.service.gov.uk/patterns/step-by-step-navigation/)
- Baymard: indicator is a 1:1 map of the real steps; past steps clickable; collapse completed steps into summaries that users scan and that "enhance users' sense of progression"; Back should return to the previous step even without a page reload (`history.pushState()`); "The best checkout flows feel linear because users never have to wonder where they are, what happens next, or whether going back will break something." [Vendor study] — [Baymard, Checkout UX Guide](https://baymard.com/learn/checkout-flow-ux-optimization); [Baymard, accordion summaries](https://baymard.com/blog/accordion-checkout-usability)
- Apple HIG: page-control dots highlight the current page "so people can estimate the page's relative position"; split views should "persistently highlight the current selection in each pane" because it "helps people stay oriented." [Guideline] — [Apple HIG: Page controls](https://developer.apple.com/design/human-interface-guidelines/page-controls); [Apple HIG: Split views](https://developer.apple.com/design/human-interface-guidelines/split-views)
- USWDS: the step indicator complements back/next navigation in a linear sequence rather than acting as the navigation itself (paraphrase of the page). [Guideline] — [USWDS: Step indicator](https://designsystem.digital.gov/components/step-indicator/)
- Tutorial practice: an overview first step; per-step durations; code "checkpoints" at the start of each step so a returning reader can catch up. [Practice] — [Ubuntu tutorial guidelines](https://ubuntu.com/tutorials/guidelines)
- NN/g: when more content continues below the visible area, add signifiers such as cut-off text to avoid false floors. [Vendor study] — [NN/g, Scrolling and Attention](https://www.nngroup.com/articles/scrolling-and-attention/)
- NN/g: sheets used for "page-like flows" "will break longstanding conventions of how users can navigate from page to page"; support the phone Back button or gesture. [Practice] — [NN/g, Bottom Sheets (Laubheimer, 11 Jun 2023)](https://www.nngroup.com/articles/bottom-sheet/)
- Press coverage of Sanchez & Wiley attributes the scrolling penalty partly to harder tracking of where information sits in a scrolling document versus clearer page markers in print-like pages. [Secondary] — [Chronicle of Higher Education](https://chronicle.com/blogs/wiredcampus/students-retain-information-in-print-like-formats-better/22088)

### Inferences

Orientation rules for a lesson viewer (my synthesis):

1. **Position cue in three places:** a visible caption ("Step 3 of 7") near the step heading, a thin progress element in the sticky bar, and the `<title>` ("Step 3 of 7: <step title> – <lesson> – <site>"). If steps can vary, show "Step 3" without a total (GOV.UK, USWDS).
2. **Step list = ordered list of the real steps,** each with its subgoal title and one of few statuses (not started / current / done; add "stuck/needs retry" only if the product truly needs it). Past steps are links. On phones the list lives in a drawer or sheet, not permanently on screen.
3. **One URL per step** and honour the browser Back button (`pushState`); Back returns to the previous step with the learner's code in the state they left it (GOV.UK, Baymard, WAI "should be saved").
4. **Prev/Next buttons carry destination titles** ("Next: Add a Text widget") rather than bare "Next" (NN/g information scent; GOV.UK Pagination block).
5. **Resume:** persist last step and per-step code server-side; the lesson entry point shows "Continue at step 4" plus the full step list (GOV.UK task list "at the start of each returning session"). Offer code checkpoints so a learner who skipped or broke earlier work can reset to the start of a step (Ubuntu).
6. **Completed steps collapse to a one-line summary** (what you did, optionally the changed lines) rather than disappearing (Baymard); a "show whole lesson" view keeps scanning and back-reference possible.
7. **Allow free movement unless a step truly depends on prior state.** NN/g wizards enforce order; GOV.UK task lists prefer any order; choose per dependency, and say why a step is locked.
8. **Show "more below" cues** inside long steps (cut-off text or a fade), because a sticky action bar can look like the end of the page.
9. **Do not use a modal sheet or carousel as the main step container;** sheets are for interruptions and forks (hints, tutor), not the main path (NN/g).

### Gaps

- No controlled study of "Step X of N" wording versus alternatives, or of how best to display statuses in lesson step lists.
- Evidence for resume/checkpoint behaviour is guideline-level (NN/g, GOV.UK, Ubuntu); no measured effect on completion was found.
- Evidence on URL-per-step vs single URL for lessons is limited to Baymard's checkout Back-button findings.
- Apple HIG Onboarding and Material 3 tabs/progress-indicator specifications were not opened.

---

## 5. Which layout patterns work for split views (instructions + workspace) at different widths, how should sticky elements behave, and how should the layout collapse on phones (tabs, bottom sheets)?

### Takeaway

Official adaptive-layout guidance puts two panes side by side only on wide windows (Material "expanded" starts at 840 dp; supporting pane 70/30, medium 50/50) and shows one pane at a time on compact windows (phones in portrait), with the supporting content below the main content, in a bottom sheet, or behind tabs. Sticky elements must stay small and must not hide keyboard focus. The reading column should keep a 50-75 character line at every width, so extra width on large screens belongs to the outline, code and preview.

### Cited Findings

#### Window classes and canonical layouts

- Android window size classes (width): compact < 600 dp ("99.96% of phones in portrait"); medium 600-839 dp (tablets in portrait, most large unfolded inner displays in portrait); expanded 840-1199 dp (tablets in landscape); large 1200-1599 dp; extra-large >= 1600 dp ("Desktop displays"); large and extra-large are opt-in; the class is "determined by the window size available to your application regardless of the type of device." [Guideline] — [Android: Use window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)
- Android/Material 3 **supporting pane**: "Secondary pane content is meaningful only in relation to the primary content." Works well on expanded-width landscape displays; "For medium width, split the display space equally between the main and supporting content. For expanded width, give 70% of the space to the main content, 30% to the supporting content." On medium or compact widths, show both only if the content adapts, "or if the additional content can be initially hidden in a bottom or side sheet accessible by means of a control"; "For compact-width displays, place the supporting content below the main content or inside a bottom sheet." [Guideline] — [Android: Canonical layouts](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts)
- **List-detail**: expanded shows both panes; medium and compact show one pane at a time, and the Back button returns from detail to list. [Guideline] — [Android: Canonical layouts](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts)
- Apple HIG split views: "Prefer using a split view in a regular — not a compact — environment"; "In a compact environment, such as iPhone in portrait orientation, it's difficult to display multiple panes without wrapping or truncating the content"; "Account for narrow, compact, and intermediate window widths"; make navigation between panes logical; "Set reasonable defaults for minimum and maximum pane sizes"; keep resizable dividers visible; "Consider letting people hide a pane when it makes sense" and "Provide multiple ways to reveal hidden panes." iPadOS split views have two or three vertical panes. (Text read from the HIG JSON endpoint `https://developer.apple.com/tutorials/data/design/human-interface-guidelines/split-views.json`.) [Guideline] — [Apple HIG: Split views](https://developer.apple.com/design/human-interface-guidelines/split-views)
- Material 1 steppers: horizontal steppers can stay fixed at the top while scrolling; vertical steppers suit narrow screens. [Guideline] — [Material Design 1: Steppers](https://m1.material.io/components/steppers.html)

#### Collapsing on phones: tabs and bottom sheets

- NN/g bottom sheets (Laubheimer, 11 Jun 2023): a form of progressive disclosure; nonmodal sheets let users keep working with the background, modal sheets block it, and expandable sheets usually start nonmodal and become modal when expanded; "intended for interruptions or a fork in the road," not the main path; keep content short and do not use sheets "for lengthy content or to replace page-to-page flows"; provide a clear Close button (not only a drag handle) and support Back; avoid stacking; sheets can hide relevant background content; "the bottom of the screen is often not the most easily reachable screen region." [Practice] — [NN/g, Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/)
- Apple HIG sheets: detents "large" (fully expanded) and "medium" (about half height); "In an iPhone app, consider supporting the medium detent to allow progressive disclosure of the sheet's content"; include a grabber (it also works with VoiceOver); use a nonmodal sheet for "supplementary items that affect the main task in the parent view"; "For complex or prolonged user flows, consider alternatives to sheets"; people expect to swipe vertically to dismiss. (Text read from `https://developer.apple.com/tutorials/data/design/human-interface-guidelines/sheets.json`.) [Guideline] — [Apple HIG: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
- NN/g tabs: switching between tabs costs when users must compare or reference content; fewer tabs is better; labels 1-2 words; accordions suit mobile. [Practice] — [NN/g, Tabs, Used Right](https://www.nngroup.com/articles/tabs-used-right/)
- Haverkamp et al. (2022): smartphone scrolling gave the least positive reading experience; tablet scrolling was better than tablet paging. [Study; abstract only] — [Semantic Scholar record](https://api.semanticscholar.org/graph/v1/paper/DOI:10.1007/s11145-022-10328-9?fields=title,abstract,year,authors,venue)

#### Sticky elements

- NN/g sticky headers (Laubheimer, 4 Apr 2021): keep them as small as possible (about 16 pt text; tap targets at least 1 cm by 1 cm); opaque background; partially persistent (hide on scroll down, show on scroll up) headers are common on mobile but the "any scroll up means show header" assumption is imperfect because users scroll up to reread; if animating, use about 300-400 ms and avoid "stalker" menus; "when implemented poorly, sticky headers are annoying, distracting, and obstruct page content." The article cites no studies. [Practice] — [NN/g, Sticky Headers](https://www.nngroup.com/articles/sticky-headers/)
- WCAG 2.2 SC 2.4.11 Focus Not Obscured (Minimum, AA): a focused component must not be "entirely hidden due to author-created content"; sticky headers, sticky footers and non-modal dialogs are typical culprits; technique C43 (CSS `scroll-padding`) is sufficient, and failure F110 covers a sticky header or footer completely hiding focus. [Guideline] — [W3C, Understanding 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)
- WCAG 2.2 SC 1.4.10 Reflow (AA): content must work without two-dimensional scrolling at 320 CSS px width (a 1280 px viewport at 400% zoom); exceptions include content needing two-dimensional layout for usage or meaning (images/maps/diagrams, video, games, presentations, data tables) and "interfaces that keep toolbars in view while content is manipulated"; code editors are not named. [Guideline] — [W3C, Understanding 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)

#### Line length in layout

- Baymard: keep lines at 80 or fewer characters even in landscape; portrait phones rarely have the problem. [Vendor study / Practice] — [Baymard line length](https://baymard.com/blog/line-length-readability)

#### Keeping instruction and code together (split attention)

- Cognitive load theory (Chandler & Sweller 1992, _British Journal of Educational Psychology_ 62(2):233-246) holds that material should be spatially integrated rather than forcing learners to coordinate separate sources. [Study; bibliographic record only was verified, the claim is from a search summary] — [University of Wollongong record](https://ro.uow.edu.au/edupapers/153); a 2024 study (n = 146) found no effects of format or presentation size on retention, comprehension or load, so the effect is not universal. [Secondary] — [TU Delft repository PDF](https://pure.tudelft.nl/ws/portalfiles/portal/213485394/Applied_Cognitive_Psychology_-_2024_-_Zhang_-_Does_presentation_size_of_instructional_materials_influence_the.pdf)
- Programming-education papers from the ICCE/APSCE conferences argue that switching between slides, an editor and a runtime splits attention and recommend showing code and its output together; search snippets only, the PDF could not be read; treat as preliminary. [Secondary] — [APSCE paper, from search results](https://rptel.apsce.net/index.php/RPTEL/article/download/2011-06006/257)

### Inferences

**Layout by window width** (my synthesis of the sources above; pixel values assume roughly 8 px average character width at 16 px body text, so 50-75 characters is about 400-600 px):

| Width (CSS px; Material class)      | Layout                                                                                                                                                                                                     | Notes                                                                                                                                                                                          |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| < 600 (compact; phones in portrait) | One pane. Step text is the page; Code and Preview are separate views via a segmented control or tab bar (3 items or fewer, 1-2 word labels), or a short task card in a nonmodal sheet with a medium detent | Slim sticky top bar (Step X of N, title, thin progress) and a bottom Prev/Next bar; keep editor state when switching views; long explanatory text belongs in the page, not in a sheet          |
| 600-839 (medium)                    | Single pane with a toggle, or two panes at 50/50 only if the code pane tolerates about 300 px                                                                                                              | Let users hide/reveal the instruction pane (Apple); sheet for tutor and hints                                                                                                                  |
| 840-1199 (expanded)                 | Two panes: instruction column (capped at 65-75 characters) plus workspace (code with preview below or in a tab)                                                                                            | M3's 70/30 would leave a supporting pane of roughly 250-360 px, too narrow for 50-75 characters, so size the instruction pane by reading width (about 400-480 px minimum) rather than by ratio |
| 1200-1599 (large)                   | Three zones: collapsible step-list rail, instructions, workspace (code plus phone preview)                                                                                                                 | Resizable dividers with min/max sizes (Apple); persistent highlight of the current step                                                                                                        |
| >= 1600 (extra-large)               | Same zones; extra width goes to the rail and a larger preview                                                                                                                                              | Never widen the prose column past about 75 characters                                                                                                                                          |

**Behaviour rules**

1. **Tutor/hints in a nonmodal bottom sheet; lesson text in the page.** NN/g and Apple both frame sheets as supplementary or fork-in-the-road content that lets users keep seeing the main task; neither supports long, page-like flows in a sheet.
2. **Tabs on phones are acceptable for Lesson / Code / Preview** but carry the switching cost NN/g warns about; reduce it by pinning a one-line "current task" above the editor and by keeping the code and run result visible together where the screen allows (split-attention rationale; preliminary).
3. **Sticky budget on phones:** at most one slim top bar and one bottom action bar; set `scroll-padding-top/bottom` to their heights so focus and anchor targets never sit under them (WCAG 2.4.11, C43); collapse the top bar on scroll down only if the step title and progress stay reachable.
4. **Layout must reflow to 320 CSS px;** keep the lesson prose and controls reflowing; handle the code editor as the likeliest reflow exception and test it with soft-wrap or a deliberate horizontal-scroll region (the code editor is not an explicit WCAG exception).
5. **Do not rely on pane switching alone for orientation:** keep "Step X of N" visible in whichever pane or view is showing.

### Gaps

- No controlled study of instruction-plus-editor layouts (side-by-side vs tabbed vs sequential) for learners; the split-attention programming papers could only be seen as search snippets, and recent split-attention work is mixed.
- The Material 3 supporting-pane page itself was not opened (404); Android's developer docs were used as the implementation of the same guidance.
- No NN/g or other source on dual-pane code-learning layouts or on how on-screen keyboards interact with sticky bars; not sourced, so no claim is made.
- The WCAG reflow exception for code editors is not explicit; this needs a conformance decision, not a citation.
- No data on the best sheet height or detent for instruction cards; Apple only offers medium/large defaults and says to consider medium for progressive disclosure.

---

## 6. What accessibility considerations apply to steppers and paged content (focus management on step change, keyboard navigation, screen reader announcements, reduced motion)?

### Takeaway

The best-evidenced rule for step changes in a JavaScript app is to update the URL and document title and move focus to the new step's heading (a five-session qualitative test with disabled users found heading focus the best of the prototypes tried, though the same authors' final advice also used a focus-receiving skip link and a live region), expose the step list as an ordered list with `aria-current="step"`, announce only non-focus-moving updates via a status live region, avoid swipe-only or auto-advancing controls, keep sticky bars from hiding focus, and honour `prefers-reduced-motion`.

### Cited Findings

#### Focus and announcements on step change

- Gatsby/Fable Tech Labs user testing (Sutton, June 2019; five 30-minute sessions with NVDA+Chrome, JAWS+Firefox, screen magnification, Dragon+keyboard and switch access) of client-side page changes: "Focusing on a heading was found to be the best experience" (saves time, makes the change clear); focusing a wrapper "worked okay" but the cue was "very subtle compared to focusing on a heading"; resetting focus to the top of the app "would be very overwhelming"; add a heading to each major section even if visually hidden because many users navigate by headings rather than landmarks; `aria-current` on links helps; a Back button would help; NVDA read some content twice; one participant said "no one is doing this well." The authors' later recommendation was a skip link that receives focus on in-site route changes, plus a live region that announces the current page on each route change. Very small n. [Vendor study, qualitative] — [Gatsby blog, user testing of accessible client-side routing](https://www.gatsbyjs.com/blog/2019-07-11-user-testing-accessible-client-routing)
- Deque (Sutton, 2018) recommends announcing view changes through the page title, ARIA live regions and/or focus management, and notes screen-reader users may not be told a page changed. [Secondary; snippet] — [Deque, Accessibility Tips in Single-Page Applications](https://www.deque.com/blog/accessibility-tips-in-single-page-applications/)
- WCAG 2.2 SC 4.1.3 Status Messages (AA): status messages (results or success of an action, waiting state, progress of a process, errors) must be programmatically determinable "through role or properties" so assistive technology can present them without moving focus; changes of context such as moving focus are excluded because screen readers already announce them; use `role="status"`, `role="alert"` or a log/live region, and test to avoid being "too chatty." [Guideline] — [W3C, Understanding 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)
- W3C WAI multi-page forms: put the step in the page title (first) and in the `<h1>`; the tutorial does not address focus management or live announcements. [Guideline] — [W3C WAI, Multi-page Forms](https://www.w3.org/WAI/tutorials/forms/multi-page/)
- GOV.UK: set a legend or label as the page heading so screen readers hear the content once; show the page number in the `<title>`; Pagination wrapped in `<nav aria-label="Pagination">` with `aria-current="page"` on the current page. [Guideline] — [GOV.UK Question pages](https://design-system.service.gov.uk/patterns/question-pages/); [GOV.UK Pagination](https://design-system.service.gov.uk/components/pagination/)
- GOV.UK step-by-step navigation: make sure the step number is read out when a screen-reader user reaches a step's button; nest non-sequential "and/or" steps as sub-headings. [Guideline] — [GOV.UK Step by step navigation](https://design-system.service.gov.uk/patterns/step-by-step-navigation/)

#### Marking the current step

- MDN: `aria-current="step"` "represents the current step within a process such as the current step in an enumerated multi step checkout flow"; "Only mark one element in a set of elements as current"; for a step indicator whose current step is visually different, "that icon's container should have `aria-current="step"`"; do not use `aria-current` instead of `aria-selected` for a `tab`. MDN does not describe how screen readers announce it. [Guideline] — [MDN: aria-current](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current)
- USWDS step indicator: ordered list of segments; visually hidden "completed"/"not completed" text; `aria-current="true"` on the current labelled segment (note: `true`, not `step`); each step needs "an explicit heading"; hide unlabelled segments from assistive technology with `aria-hidden="true"`; USWDS reports 9 WCAG 2.1 AA tests: 7 passed, 2 conditional, 0 failed. [Guideline] — [USWDS: Step indicator](https://designsystem.digital.gov/components/step-indicator/)
- W3C WAI example: ordered list, visually hidden "Current:" text, completed steps as links. [Guideline] — [W3C WAI, Multi-page Forms](https://www.w3.org/WAI/tutorials/forms/multi-page/)

#### Keyboard and tab-style controls

- ARIA Authoring Practices tabs pattern: Tab moves into the tab list on the active tab and again out to the panel; Left/Right Arrow (Up/Down for vertical lists) move between tabs with wrap-around; Home/End optional; Space/Enter activate when not auto-activated; "It is recommended that tabs activate automatically when they receive focus" when panels display without noticeable latency; roles `tablist`, `tab`, `tabpanel`, with `aria-selected`, `aria-controls` and `aria-labelledby`. [Guideline] — [W3C APG: Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)
- NN/g bottom sheets: a visible Close button helps screen-reader and keyboard users; swipe-only dismissal can be inaccessible to people who cannot swipe precisely. [Practice] — [NN/g, Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/)
- Apple HIG: a sheet grabber works with VoiceOver so people can resize it without seeing the screen; page controls: "Avoid animating page transitions during scrubbing." [Guideline] — [Apple HIG: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets); [Apple HIG: Page controls](https://developer.apple.com/design/human-interface-guidelines/page-controls)
- NN/g: "Do not auto-forward on mobile devices" for carousels. (NN/g's carousel article does not cover pausing controls or accessibility.) [Vendor study] — [NN/g, Carousel Usability](https://www.nngroup.com/articles/designing-effective-carousels/)
- GOV.UK: always include a Back link; do not break the browser Back button. [Guideline] — [GOV.UK Question pages](https://design-system.service.gov.uk/patterns/question-pages/)

#### Reduced motion, reflow and sticky UI

- MDN `prefers-reduced-motion`: detects a setting to "minimize the amount of non-essential motion"; values `no-preference` and `reduce`; animations such as "scaling or panning large objects can be vestibular motion triggers"; the example replaces a scaling animation with a gentler opacity dissolve, and the page describes the setting as asking to remove, reduce or replace motion. [Guideline] — [MDN: prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
- WCAG 2.2 SC 2.3.3 Animation from Interactions (AAA): "Motion animation triggered by interaction can be disabled" unless essential; techniques include the `prefers-reduced-motion` query (C39, SCR40). [Guideline] — [W3C, Understanding 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)
- WCAG 2.4.11 (sticky UI must not fully hide focus; use `scroll-padding`) and 1.4.10 (reflow at 320 CSS px). [Guideline] — [W3C, Understanding 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html); [W3C, Understanding 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)
- NN/g notes sticky/animated chrome should be unobtrusive; 16 pt text and 1 cm tap targets for sticky headers. [Practice] — [NN/g, Sticky Headers](https://www.nngroup.com/articles/sticky-headers/)

### Inferences

Accessibility checklist for a step-based lesson viewer (my synthesis):

1. **On step change:** update the URL and `<title>` ("Step 3 of 7: <title> – …"); move focus to the new step's `<h2>` (give it `tabindex="-1"`), the option that tested best in the Gatsby/Fable sessions. The same authors' final recommendation also used a focus-receiving skip link and a live region announcing the current page, and WCAG 4.1.3 treats a focus move as a change of context that screen readers already announce, so choose one primary mechanism and verify it with NVDA, JAWS and VoiceOver to avoid the duplicate reading the test observed.
2. **For updates that do not move focus** (autosave, "check passed", "run finished"): use `role="status"` (polite), reserve `role="alert"` for errors; keep messages short to avoid chattiness.
3. **Step list:** `<ol>` with one element carrying `aria-current="step"` (MDN) and visually hidden "completed"/"current" text, because the pages read do not document how screen readers announce `aria-current`. USWDS uses `aria-current="true"` while MDN names `step`; both are listed as valid values by MDN, but no source read says which is better supported. Every step has a real heading.
4. **Prev/Next controls are real buttons or links** whose accessible names include the destination step title; never swipe-only, hover-only or auto-advancing; no scroll-to-advance.
5. **If the phone layout uses tabs for Lesson / Code / Preview,** implement the APG tabs pattern (arrow keys, automatic activation only if panels are preloaded); the step list is not a tablist, so use `aria-current`, not `aria-selected`.
6. **Bottom sheets:** visible Close button, Back gesture support, grabber with a VoiceOver-friendly role; do not make the sheet the only way to reach step content.
7. **Motion:** use short fade or no transition between steps under `prefers-reduced-motion: reduce` (replace, don't merely shrink), never parallax or slide for step changes by default, and honour WCAG 2.3.3 (AAA) by offering an in-app switch too.
8. **Sticky bars:** apply `scroll-padding` equal to bar height; test Tab order so focus never lands fully under a bar (2.4.11). Test at 320 px reflow and 200-400% zoom.
9. **Give each major region a heading,** even visually hidden, since many screen-reader users navigate by headings (Gatsby/Fable test).

### Gaps

- ARIA Authoring Practices has no stepper/wizard pattern; I found no W3C-authored guidance on focus management for step changes. The best evidence is a five-session qualitative test and vendor blogs.
- The WAI multi-page forms tutorial does not cover focus or live announcements.
- MDN's `aria-current` page says nothing about how screen readers announce it; the `step` (MDN) vs `true` (USWDS) divergence is not reconciled in any source read.
- No source read covers voice-control users, switch users or screen magnification for steppers beyond the Gatsby test participants.
- The ARIA APG carousel pattern was not opened.

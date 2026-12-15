(() => {
  "use strict";

  const key = date => {
    const pad = value => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  };
  const shift = (date, days) => {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
  };

  window.CreativeDemo = {
    create() {
      const now = new Date();
      const today = key(now);
      const day = offset => key(shift(now, offset));
      const stamp = new Date().toISOString();
      return {
        schemaVersion: 1,
        owner: { name: "Annie", workspaceName: "Annie's work station" },
        currentProjectId: "project-workstation",
        projects: [
          { id: "project-workstation", name: "Personal Workstation Setup", stage: "In Progress", createdAt: stamp },
          { id: "project-journal", name: "Slow Living Journal", stage: "Planning", createdAt: stamp }
        ],
        tasks: [
          { id: "task-layout", title: "Refine the workspace layout", projectId: "project-workstation", date: today, done: false, createdAt: stamp, completedAt: null, sourceReviewId: null },
          { id: "task-tools", title: "Curate five favorite creative tools", projectId: "project-workstation", date: today, done: false, createdAt: stamp, completedAt: null, sourceReviewId: null },
          { id: "task-copy", title: "Write the English welcome copy", projectId: "project-workstation", date: today, done: true, createdAt: stamp, completedAt: stamp, sourceReviewId: null },
          { id: "task-colors", title: "Choose a soft folder color palette", projectId: "project-workstation", date: today, done: false, createdAt: stamp, completedAt: null, sourceReviewId: null },
          { id: "task-motion", title: "Review the folder hover motion", projectId: "project-workstation", date: day(1), done: false, createdAt: stamp, completedAt: null, sourceReviewId: null },
          { id: "task-outline", title: "Outline the first slow living entry", projectId: "project-journal", date: today, done: false, createdAt: stamp, completedAt: null, sourceReviewId: null },
          { id: "task-archive", title: "Organize last month’s reference notes", projectId: "project-workstation", date: day(-2), done: false, createdAt: stamp, completedAt: null, sourceReviewId: null }
        ],
        topics: [
          { id: "topic-reset", title: "A gentle weekly reset for creative minds", content: "A practical reset ritual that clears mental clutter without turning creativity into a rigid routine.", status: "Idea", platform: "Blog", sourceIdeaId: null },
          { id: "topic-desk", title: "What a calm digital desk looks like", content: "A visual essay about keeping only the tools that support the work within reach.", status: "Drafting", platform: "Pinterest", sourceIdeaId: null }
        ],
        calendar: [
          { id: "calendar-welcome", title: "Publish the workspace welcome note", date: day(3), projectId: "project-workstation", platform: "Blog", status: "Scheduled", note: "Keep it warm and concise." },
          { id: "calendar-process", title: "Share the folder design process", date: day(3), projectId: "project-workstation", platform: "Pinterest", status: "Draft", note: "Use six color swatches." },
          { id: "calendar-journal", title: "Slow living journal: entry 01", date: day(6), projectId: "project-journal", platform: "Blog", status: "Idea", note: "" }
        ],
        deals: [
          { id: "deal-studio", brand: "North Studio", title: "Creative desk story", projectId: "project-workstation", amount: "850", currency: "USD", deadline: day(12), status: "Conversation", note: "Demo inquiry — confirm scope before drafting." }
        ],
        tools: [
          { id: "tool-pinterest", name: "Pinterest", purpose: "Discover visual references and build themed moodboards.", group: "Inspiration Sites", category: "Design Reference", url: "https://www.pinterest.com/", favorite: true, custom: false },
          { id: "tool-huaban", name: "Huaban", purpose: "Collect visual inspiration and curated design boards.", group: "Inspiration Sites", category: "Design Reference", url: "https://huaban.com/", favorite: false, custom: false },
          { id: "tool-23rd", name: "23rd", purpose: "Explore digital design references and interface ideas.", group: "Inspiration Sites", category: "Design Reference", url: "https://23rd.dev/", favorite: false, custom: false },
          { id: "tool-rareui", name: "Rare UI", purpose: "Browse a curated collection of interface design references.", group: "Inspiration Sites", category: "UI Components", url: "https://rareui.com/", favorite: true, custom: false },
          { id: "tool-pryzm", name: "Pryzm Flow", purpose: "Explore motion and interaction design references.", group: "Inspiration Sites", category: "Motion Backgrounds", url: "https://pryzm.design/flow", favorite: false, custom: false },
          { id: "tool-sketchfab", name: "Sketchfab", purpose: "Discover and preview 3D models from creative communities.", group: "Inspiration Sites", category: "3D Assets", url: "https://sketchfab.com/", favorite: false, custom: false },
          { id: "tool-aceternity", name: "Aceternity UI", purpose: "Browse animated interface components and implementation examples.", group: "Inspiration Sites", category: "UI Components", url: "https://ui.aceternity.com/components", favorite: true, custom: false },
          { id: "tool-toolfolio", name: "Toolfolio", purpose: "Navigate a curated directory of creative tools and resources.", group: "Inspiration Sites", category: "Tool Directories", url: "https://toolfolio.io/", favorite: false, custom: false },
          { id: "tool-coolors", name: "Coolors", purpose: "Generate, adjust, and save cohesive color palettes.", group: "Color Tools", category: "Palette Generator", url: "https://coolors.co/", favorite: true, custom: false },
          { id: "tool-adobe-color", name: "Adobe Color", purpose: "Explore color harmony rules and accessibility checks.", group: "Color Tools", category: "Color Wheel", url: "https://color.adobe.com/create/color-wheel", favorite: false, custom: false },
          { id: "tool-realtime", name: "Realtime Colors", purpose: "Preview color palettes and typography on realistic interfaces.", group: "Color Tools", category: "Palette Preview", url: "https://www.realtimecolors.com/", favorite: false, custom: false },
          { id: "tool-google-fonts", name: "Google Fonts", purpose: "Browse font families and read the license attached to each family.", group: "Font Library", category: "Font Directory", url: "https://fonts.google.com/", license: "License varies by font. Open the family’s license before commercial use.", favorite: true, custom: false },
          { id: "tool-font-squirrel", name: "Font Squirrel", purpose: "Find downloadable fonts with detailed license information.", group: "Font Library", category: "Font Directory", url: "https://www.fontsquirrel.com/", license: "License varies by font. Read the individual license; a download is not blanket commercial permission.", favorite: false, custom: false }
        ],
        skills: [
          { id: "skill-brief", name: "Creative Brief Clarifier", category: "Design", type: "Prompt Template", purpose: "Turn a loose visual idea into a focused creative brief.", preparation: "Bring the goal, intended audience, and any visual references you already have.", compatibility: "Works in any writing or AI chat tool. Nothing is installed by this template.", officialUrl: "", example: "Help me shape a creative brief for [project]. Ask me about the audience, mood, deliverables, constraints, and one thing the design must avoid.", favorite: true },
          { id: "skill-storyboard", name: "Six-Frame Storyboard", category: "Video", type: "Prompt Template", purpose: "Shape a short concept into a clear six-frame visual sequence.", preparation: "Prepare the core message, desired duration, and target platform.", compatibility: "Copy into your preferred planning or AI writing tool. No external Skill is executed.", officialUrl: "", example: "Turn this idea into six storyboard frames: [idea]. For each frame, describe the shot, action, on-screen text, and transition.", favorite: false },
          { id: "skill-edit", name: "Gentle Editing Pass", category: "Writing", type: "Prompt Template", purpose: "Tighten a draft while preserving your natural voice.", preparation: "Paste a complete draft and identify its intended reader.", compatibility: "Works in any editor or AI chat tool. This is a reusable prompt, not an installed Skill.", officialUrl: "", example: "Edit this draft for clarity and rhythm without making it sound corporate. Preserve my voice and explain only the significant changes: [draft]", favorite: true },
          { id: "skill-week", name: "Realistic Week Planner", category: "Office", type: "Prompt Template", purpose: "Turn a crowded task list into a humane, prioritized week.", preparation: "List commitments, available hours, deadlines, and tasks that can wait.", compatibility: "Works with any notes, calendar, or AI planning tool. It does not modify your calendar.", officialUrl: "", example: "Help me plan a realistic five-day week from these tasks: [tasks]. Protect focus time, leave buffer space, and flag anything that should be deferred.", favorite: false },
          { id: "skill-copy", name: "Landing Page Copy Sketch", category: "Web", type: "Prompt Template", purpose: "Draft a concise page narrative before jumping into visual design.", preparation: "Know the page goal, audience problem, and primary call to action.", compatibility: "A copy-and-paste template for writing tools; no website changes are made automatically.", officialUrl: "", example: "Draft landing page copy for [product] aimed at [audience]. Include a specific headline, short introduction, three benefits, and one calm call to action.", favorite: false },
          { id: "skill-critique", name: "Interface Detail Review", category: "Design", type: "Prompt Template", purpose: "Review hierarchy, spacing, states, and accessibility before polishing.", preparation: "Provide a screenshot or a clear description of the interface and its purpose.", compatibility: "Use with a design review or multimodal AI tool. It cannot inspect files unless your tool supports them.", officialUrl: "", example: "Review this interface for hierarchy, spacing, readable type, empty states, keyboard access, and responsive behavior. Prioritize issues over aesthetic preferences: [interface]", favorite: false }
        ],
        assets: [
          { id: "asset-mood", projectId: "project-workstation", name: "Moodboard direction", type: "Prompt", usage: "Visual exploration", note: "Cream paper, berry ink, frosted color tabs, crisp borders, warm natural light. No people.", url: "", createdAt: stamp },
          { id: "asset-copy", projectId: "project-workstation", name: "Welcome copy notes", type: "Document", usage: "Homepage", note: "A home for every idea. A space for creativity to grow.", url: "", createdAt: stamp },
          { id: "asset-reference", projectId: "project-workstation", name: "Interface reference board", type: "Image", usage: "Layout research", note: "External reference board. The preview does not import or duplicate its images.", url: "https://www.pinterest.com/", createdAt: stamp },
          { id: "asset-journal", projectId: "project-journal", name: "Journal writing prompts", type: "Prompt", usage: "First entry", note: "What made today feel spacious? What would I like to remember?", url: "", createdAt: stamp }
        ],
        works: [
          { id: "work-palette", title: "Color Palette Playground", description: "A tiny interactive study of the workspace palette.", type: "Web Tool", date: today, projectId: "project-workstation", url: "", preview: "palette", cover: "" },
          { id: "work-brief", title: "Creative Brief Mini Deck", description: "An interactive, keyboard-friendly miniature brief with three slides.", type: "HTML Presentation", date: day(-4), projectId: "project-workstation", url: "", preview: "brief", cover: "" },
          { id: "work-journal", title: "Slow Living Journal", description: "An editorial concept for thoughtful everyday notes.", type: "Web Page", date: day(-1), projectId: "project-journal", url: "", preview: "journal", cover: "" }
        ],
        reviews: [
          { id: "review-boundaries", title: "Clear boundaries made the canvas calmer", date: today, projectId: "project-workstation", tags: ["Interface", "Layout"], problem: "The first layout idea had too many equally prominent regions.", attempt: "I reduced decorative shadows and used thin berry borders to separate the panels.", lesson: "A calm workspace does not need fewer features; it needs clearer visual priorities.", nextAction: "Write a short launch checklist" },
          { id: "review-tools", title: "A smaller tool library is more useful", date: day(-3), projectId: "project-workstation", tags: ["Tools"], problem: "Saving every interesting tool made the library difficult to scan.", attempt: "I added purpose notes and favorites instead of collecting more links.", lesson: "A useful collection explains why each item deserves its place.", nextAction: "" },
          { id: "review-writing", title: "Leave breathing room in the first draft", date: day(-2), projectId: "project-journal", tags: ["Writing"], problem: "The first outline tried to cover too many ideas.", attempt: "I chose one small moment and let the details carry the story.", lesson: "Specific moments create more connection than broad conclusions.", nextAction: "" }
        ],
        inspirations: [
          { id: "idea-light", title: "Late afternoon window light", content: "Soft shadows could inspire a quiet color study.", date: today, category: "Visual", projectId: "project-workstation", source: "Observation", topicId: null },
          { id: "idea-small", title: "The value of a smaller canvas", content: "Constraints can make the next step feel obvious.", date: today, category: "Content", projectId: null, source: "Thinking", topicId: null },
          { id: "idea-tabs", title: "Colored tabs in an old notebook", content: "A physical reference for the folder navigation.", date: day(-1), category: "Visual", projectId: "project-workstation", source: "Notebook", topicId: null },
          { id: "idea-reset", title: "A reset ritual that is not another task", content: "Could this become a short reflective article?", date: day(1), category: "Content", projectId: "project-journal", source: "Conversation", topicId: null },
          { id: "idea-note", title: "Buy fresh paper", content: "For the next offline sketching session.", date: today, category: "Note", projectId: null, source: "Quick note", topicId: null }
        ]
      };
    }
  };
})();

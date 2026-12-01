/* Fictional records for the static Monitor prototype. Values do not describe collected activity. */
(() => {
  const scenarios = [
    {
      id: "bsd-flood", name: "BSD flood", original: "monitor.html",
      volume: [57, 63, 58, 78, 69, 95, 82, 74, 93, 108, 152, 127, 110, 89],
      negative: 0.43, shift: 0.18, engagement: 1,
      topics: ["Access roads", "Flood advisories", "Community clean-up", "Toll gate delays", "Drainage repairs", "Access maps", "Side streets", "Repeat flooding", "Recovery timeline", "Water levels", "Business hours", "Travel disruption"],
      subjects: [
        "Residents share updates on access roads after heavy rain",
        "Flood response teams post a route advisory",
        "Neighbourhood volunteers organise a clean-up",
        "Commuters discuss delays near the toll gate",
        "Drainage repairs prompt questions from residents",
        "Community groups share a temporary access map",
        "Drivers report standing water on side streets",
        "Residents raise concerns about repeat flooding",
        "Local briefing outlines the recovery timetable",
        "Heavy rain renews discussion about water levels",
        "Area businesses share revised opening hours",
        "A weekend update reports easing travel disruption",
      ],
    },
    {
      id: "bsd-toll", name: "BSD toll gate traffic", original: "monitor-toll.html",
      volume: [49, 53, 48, 44, 91, 85, 63, 75, 81, 72, 104, 116, 89, 65],
      negative: 0.56, shift: 0.09, engagement: 0.86,
      topics: ["Toll gate delays", "Lane changes", "Alternate routes", "Road closures", "Peak-hour traffic", "Exit layout"],
      subjects: [
        "Commuters compare morning toll gate delays",
        "Lane changes prompt questions about signs",
        "Drivers share alternate entry points",
        "Traffic briefing covers the weekend closure",
        "Residents discuss peak-hour travel times",
        "Road operators explain the new exit layout",
      ],
    },
    {
      id: "brand-accounts", name: "Brand accounts", original: "monitor-accounts.html",
      volume: [22, 27, 18, 30, 35, 24, 31, 34, 41, 27, 43, 35, 33, 28],
      negative: 0.19, shift: 0.04, engagement: 0.62,
      topics: ["Community events", "Service updates", "Programme participation", "Opening hours", "Community events", "Weekend updates"],
      subjects: [
        "Followers react to a neighbourhood event announcement",
        "Service update answers common visitor questions",
        "A community recap highlights programme participation",
        "Visitors ask about opening hours",
        "Followers share their experience at a local event",
        "Brand account publishes a weekend reminder",
      ],
    },
    {
      id: "nava-price", name: "Nava Park price talk", original: "monitor-nava.html",
      volume: [0, 3, 0, 5, 2, 0, 1, 0, 0, 3, 0, 0, 3, 0],
      negative: 0.12, shift: 0.06, engagement: 0.3,
      topics: ["Property prices", "Buyer information", "Property announcements", "Market interest"],
      subjects: [
        "Forum participants discuss a sample property price update",
        "Buyers compare details from an information session",
        "Residents ask about a new property announcement",
        "An area market briefing notes early interest",
      ],
    },
    {
      id: "competitor-launch", name: "Competitor launch chatter", original: "monitor-launch.html",
      volume: Array(14).fill(0), negative: 0, shift: 0, engagement: 0,
      topics: [],
      subjects: [],
    },
  ];
  const sources = {
    social: ["Instagram", "TikTok", "X", "YouTube", "Facebook", "Threads"],
    news: ["Metro Desk", "City Bulletin", "Regional Wire", "Community Ledger"],
  };
  const days = Array.from({ length: 14 }, (_, index) => "2026-11-" + (16 + index));
  const records = [];

  scenarios.forEach((issue, issueIndex) => {
    let seed = 314159 + issueIndex * 3571;
    const random = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    issue.volume.forEach((count, dayIndex) => {
      for (let item = 0; item < count; item++) {
        const lane = random() < 0.25 ? "news" : "social";
        const source = sources[lane][Math.floor(random() ** 1.43 * sources[lane].length)];
        const signal = random();
        const unlabelled = issue.id === "nava-price" ? 0.38 : 0.08;
        const negative = issue.negative + ([10, 11].includes(dayIndex) ? issue.shift : 0);
        const sentiment = signal < unlabelled ? "unlabelled"
          : signal < unlabelled + negative ? "negative"
          : signal < 0.79 ? "neutral" : "positive";
        const interactionScore = random() ** 3 * issue.engagement * 980;
        const engagement = lane === "social" && random() > 0.1 ? Math.round(interactionScore) : null;
        const tone = lane === "news" && sentiment === "negative" ? -(1 + Math.round(random() * 87) / 10) : null;
        const subjectSignal = ((item * 31 + dayIndex * 47) % 101) / 101;
        const subjectIndex = Math.floor(subjectSignal ** 1.6 * issue.subjects.length);
        const impressions = lane === "social" ? 240 + (item * 97 + dayIndex * 389) % 4900 + (engagement ?? 0) * 9 : null;
        const interactions = engagement === null ? null : {
          likes: Math.floor(engagement * 0.67),
          comments: Math.floor(engagement * 0.16),
          shares: Math.floor(engagement * 0.1),
        };
        if (interactions) interactions.saves = engagement - interactions.likes - interactions.comments - interactions.shares;
        records.push({
          id: [issue.id, dayIndex, item].join("-"),
          issue: issue.id, date: days[dayIndex], lane, source, sentiment, tone,
          title: issue.subjects[subjectIndex],
          topic: issue.topics[subjectIndex],
          account: lane === "news" ? source : ["Sample Civic Desk", "Sample City Notes", "Sample Community Wire"][item % 3],
          impressions, engagement, interactions,
        });
      }
    });
  });

  window.RadarMonitorSample = {
    issues: scenarios.map(({ id, name, original, topics }) => ({ id, name, original, topics: [...new Set(topics)] })),
    days,
    sources,
    records,
  };
})();

/**
 * Small first steps for a goal, picked by the words in its title. Plain rules on the device:
 * nothing about your goals leaves it. Each step comes with a starting time you can change.
 */
export type StepIdea = readonly [title: string, minutes: number];

const KINDS: [RegExp, StepIdea[]][] = [
  [/\b(script|screenplay|book|novel|story|essay|thesis|article|blog|write|writing|edit|editing|draft)\b/i,
    [['List what still needs fixing', 20], ['Edit one scene or section', 45], ['Read it aloud once', 30], ['Send it to someone for notes', 15]]],
  [/\b(run|running|marathon|fit|fitness|gym|weight|health|healthy|walk|swim|yoga|strength)\b/i,
    [["Plan this week's sessions", 15], ['One 20-minute session', 20], ['Get what you need for it', 30], ['Note how it went for a week', 10]]],
  [/\b(learn|course|language|study|exam|class|code|coding|degree|skill)\b/i,
    [['Pick the course or book', 20], ['One 30-minute lesson', 30], ['Practise for 20 minutes', 20], ['Test yourself on it', 30]]],
  [/\b(job|career|apply|application|cv|resume|interview|promotion|portfolio)\b/i,
    [['Update your CV', 60], ["List 5 places you'd like to work", 30], ['Send one application', 45], ['Practise one interview question', 20]]],
  [/\b(trip|travel|holiday|vacation|move|moving|visit)\b/i,
    [['Pick the dates', 15], ['Set a budget', 20], ['Book the main thing', 30], ['Make a packing list', 15]]],
  [/\b(save|saving|money|budget|debt|invest)\b/i,
    [['Write down this month\'s spending', 30], ['Pick one thing to cut', 10], ['Set up an automatic saving', 15], ['Check in at the end of the week', 10]]],
  [/\b(film|movie|music|song|album|paint|painting|draw|drawing|photo|photography|design|create|make|build|app)\b/i,
    [['Decide what the first version is', 20], ['Make a rough first part', 60], ['Show it to one person', 15], ['Fix the one thing that bugs you most', 45]]],
];
const ANY: StepIdea[] = [['Decide what "done" looks like', 15], ['List the parts', 20], ['Do the first 30 minutes', 30], ['Tell someone about it', 10]];

/** Up to `max` step ideas for this goal that aren't already among its steps. */
export function stepIdeas(goal: string, existing: string[], max = 3): StepIdea[] {
  const have = new Set(existing.map(s => s.trim().toLowerCase()));
  const pool = KINDS.find(([re]) => re.test(goal))?.[1] ?? ANY;
  return [...pool, ...ANY].filter(([t]) => !have.has(t.toLowerCase())).filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i).slice(0, max);
}

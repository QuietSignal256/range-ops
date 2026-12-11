// ============================================================
// RANGE OPS — DRILL LIBRARY
// ============================================================
// This is the one code file used to add or edit BUILT-IN drills.
// Edit this file in GitHub: open drills.js, select the pencil icon,
// make your changes, then Commit changes. The website updates after
// the GitHub Pages deployment finishes.
//
// HOW TO EDIT A DRILL
// 1. Find the drill by its name below.
// 2. Change the text between the quotation marks.
// 3. To add a drill, copy the TEMPLATE at the bottom of this file,
//    paste it as a new item inside the array, and fill it in.
// 4. Keep each drill separated by a comma.
// 5. Use one of these categories exactly:
//    'Foundational Skills', 'Movement & Transitions', 'Team'.
//
// FIELDS
// id          Unique permanent ID. Keep it unchanged when editing.
// sourceId    Original reference ID. Keep it unchanged when editing.
// name        Name shown in the Drill Library.
// category    One of the three categories listed above.
// focus       Short description shown in the drill reference.
// setupTargets, roundGear, startPosition, procedure, scoringPar
//             Text displayed in the corresponding drill detail sections.
// safety      Optional safety note.
// notes       Optional additional note.
// sourceUrl and sourceLabel are optional link details.
// hideHitFactor and resultLog are optional display settings used by
// some existing references. Leave them alone unless you know they
// are needed for that drill.
//
// IMPORTANT
// - Keep id and sourceId unique for every drill.
// - Put text inside single quotes. Escape an apostrophe as \\'
//   or use a template literal with backticks.
// - Do not delete the opening or closing array brackets.
// - Device-created drills are stored separately and are not edited here.
// - Keep detailed course procedures in approved department materials.
// ============================================================
window.RANGE_BUDDY_BUILTIN_DRILLS = [
  {
    id: 'builtin-bill-drill',
    sourceId: 'bill-drill',
    name: 'Bill Drill',
    category: 'Foundational Skills',
    focus: 'Foundational practical-shooting performance reference.',
    setupTargets: 'Refer to current approved course documentation.',
    roundGear: 'Refer to current approved course documentation.',
    startPosition: 'Refer to current approved course documentation.',
    procedure: '',
    scoringPar: 'Record the applicable scoring method and performance standard from approved course documentation.',
    safety: 'Follow all applicable range safety rules and instructor commands.',
    notes: ''
  },
  {
    id: 'builtin-blake-drill',
    sourceId: 'blake-drill',
    name: 'Blake Drill',
    category: 'Foundational Skills',
    focus: 'Practical-shooting performance reference focused on consistency.',
    setupTargets: 'Refer to current approved course documentation.',
    roundGear: 'Refer to current approved course documentation.',
    startPosition: 'Refer to current approved course documentation.',
    procedure: '',
    scoringPar: 'Record the applicable scoring method and performance standard from approved course documentation.',
    safety: 'Follow all applicable range safety rules and instructor commands.',
    notes: ''
  },
  {
    id: 'builtin-pistol-bill-drill',
    sourceId: 'pistol-bill-drill',
    name: 'Pistol Bill Drill Rundown',
    category: 'Foundational Skills',
    focus: 'Pistol-focused practical-shooting performance reference.',
    setupTargets: 'Refer to current approved course documentation.',
    roundGear: 'Refer to current approved course documentation.',
    startPosition: 'Refer to current approved course documentation.',
    procedure: '',
    scoringPar: 'Record the applicable scoring method and performance standard from approved course documentation.',
    safety: 'Follow all applicable range safety rules and instructor commands.',
    notes: ''
  },
  {
    id: 'builtin-rifle-bill-drill',
    sourceId: 'rifle-bill-drill',
    name: 'Rifle Bill Drill Rundown',
    category: 'Foundational Skills',
    focus: 'Rifle-focused practical-shooting performance reference.',
    setupTargets: 'Refer to current approved course documentation.',
    roundGear: 'Refer to current approved course documentation.',
    startPosition: 'Refer to current approved course documentation.',
    procedure: '',
    scoringPar: 'Record the applicable scoring method and performance standard from approved course documentation.',
    safety: 'Follow all applicable range safety rules and instructor commands.',
    notes: ''
  },
  {
    id: 'builtin-uspsa-99-11',
    sourceId: 'uspsa-99-11',
    name: 'El Presidente — USPSA Classifier 99-11',
    category: 'Foundational Skills',
    focus: 'USPSA classifier reference. Use the current official source for authoritative course and scoring information.',
    setupTargets: 'Refer to the current official USPSA classifier documentation.',
    roundGear: 'Refer to the current official USPSA classifier documentation.',
    startPosition: 'Refer to the current official USPSA classifier documentation.',
    procedure: '',
    scoringPar: 'Use current official USPSA classifier scoring and classification standards.',
    safety: 'Follow all applicable range safety rules and instructor commands.',
    notes: 'Official reference: USPSA Classifier Library.',
    sourceUrl: 'https://uspsa.org/classifiers',
    sourceLabel: 'Official USPSA Classifier Library'
  },
  {
    id: 'builtin-stand-and-deliver',
    sourceId: 'stand-and-deliver',
    name: 'Stand and Deliver',
    category: 'Team',
    focus: 'Performance assessment reference. Consult the current approved course documentation for standards.',
    setupTargets: 'Refer to current approved course documentation.',
    roundGear: 'Refer to current approved course documentation.',
    startPosition: 'Refer to current approved course documentation.',
    procedure: '',
    scoringPar: 'Record the applicable pass standard from approved course documentation.',
    safety: 'Follow all applicable range safety rules and instructor commands.',
    notes: '',
    hideHitFactor: true,
    resultLog: 'go'
  },
  {
    id: 'builtin-team-invite',
    sourceId: 'team-invite',
    name: 'Team Invite',
    category: 'Team',
    focus: 'Team-training performance assessment reference. Consult approved course documentation for standards.',
    setupTargets: 'Refer to current approved course documentation.',
    roundGear: 'Refer to current approved course documentation.',
    startPosition: 'Refer to current approved course documentation.',
    procedure: '',
    scoringPar: 'Record the applicable pass standard from approved course documentation.',
    safety: 'Follow all applicable range safety rules and instructor commands.',
    notes: '',
    hideHitFactor: true,
    resultLog: 'go'
  },
  {
    id: 'builtin-mxad',
    sourceId: 'mxad',
    name: 'MXAD',
    category: 'Foundational Skills',
    focus: 'Practical-shooting performance reference. Consult the original instructor-approved material for course details.',
    setupTargets: 'Refer to current approved course documentation.',
    roundGear: 'Refer to current approved course documentation.',
    startPosition: 'Refer to current approved course documentation.',
    procedure: '',
    scoringPar: 'Record the applicable scoring method and performance standard from approved course documentation.',
    safety: 'Follow all applicable range safety rules and instructor commands.',
    notes: 'Reference name and attribution retained from the previous library entry.',
    resultLog: 'hf'
  },
  {
    id: 'builtin-four-aces',
    sourceId: 'four-aces',
    name: 'Four Aces',
    category: 'Foundational Skills',
    focus: 'Practical-shooting performance reference. Consult the current approved course documentation for standards.',
    setupTargets: 'Refer to current approved course documentation.',
    roundGear: 'Refer to current approved course documentation.',
    startPosition: 'Refer to current approved course documentation.',
    procedure: '',
    scoringPar: 'Record the applicable scoring method and performance standard from approved course documentation.',
    safety: 'Follow all applicable range safety rules and instructor commands.',
    notes: 'Also known as Double–Reload–Double in the historical library reference.',
    hideHitFactor: true,
    resultLog: 'time'
  }
];

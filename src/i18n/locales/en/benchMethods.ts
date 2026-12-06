export default {
  tableError: 'Could not import the fidelity table. Show file error.',
  standardError: 'Could not import the standard. Show file error.',
  flipped: ' (flipped)',
  joinTip: 'The overhang this part joins on',
  droppedSite: 'of {{source}} still carries the {{enzyme}} site, so the reaction cuts it again.',
  droppedBlunt: 'of {{source}} has a blunt end, so there is no overhang to join it by.',
  unnamedEnzyme: 'enzyme',
  noAssembly: 'The parts do not assemble.',
  goldenEmpty:
    'Open the destination vector and the parts to put in it, or shelve them from a digest in the Cloning tab, then choose the enzyme they were designed for.',
  enzyme: 'Enzyme',
  and: 'and',
  second: 'Second enzyme',
  noOther: 'no other',
  goldenTube: 'Documents in the Golden Gate',
  chooseType: 'Choose a Type IIS enzyme.',
  tickDocs: 'Tick the documents to put in the tube.',
  selfAssembled: '1 part closes on itself into a {{size}} bp circle, in this order:',
  assembled: '{{count}} parts join into a {{size}} bp circle, in this order:',
  order: 'Assembly order',
  leftOut_one: '1 piece left out',
  leftOut_other: '{{count}} pieces left out',
  goldenName: 'Name of the Golden Gate product',
  goldenAssemble: 'Assemble by Golden Gate',
  openTip: 'Open the product as a new document',
  assemble: 'Assemble',
  entryResult: 'Entry clone:',
  expressionResult: 'Expression clone:',
  openClone: 'Open clone',
  openByproduct: 'Open byproduct',
  byproductTip: 'The other circle the reaction makes, which carries the ccdB cassette',
  gatewayEmpty:
    'Open both molecules: the {{first}} and the {{second}}, each in its own tab. Their att sites are read from the annotation the files carry.',
  substrate: 'attB substrate',
  entry: 'entry clone',
  donor: 'donor vector',
  destinationVector: 'destination vector',
  noSites: 'no att sites',
  bpTip: 'attB × attP: an attB substrate into a donor vector, giving an entry clone',
  lrTip: 'attL × attR: an entry clone into a destination vector, giving an expression clone',
  chooseTab: 'choose a tab',
  reaction: 'Reaction type',
  gatewayChoose:
    'Choose the {{first}} and the {{second}}. A {{reaction}} needs two {{a}} sites on the first and two {{b}} sites on the second.',
  dest: 'Destination',
  noPosition: 'none found',
  excluded: 'left out',
  circle: '{{size}} bp circle',
  assembleNamed: 'Assemble {{name}}',
  checkNamed: 'Check primers for {{name}}',
  checkTip: 'Assemble, then design colony-PCR primers across each junction of the circle',
  check: 'Check primers…',
  importStandard: 'Import a standard',
  standardHint:
    'A text or CSV file with one position per line: its name, then the overhang it starts with and the overhang it ends with, like <row>Promoter,GGAG,TACT</row>. A first line <header># Name, BsmBI</header> names the standard and the enzyme it is cut with. It is read in your browser and kept there.',
  standardFile: 'Standard file',
  added: '{{name}}: {{count}} positions.',
  chooseFile: 'Choose file…',
  imported: 'Imported standards',
  removeName: 'Remove {{name}}',
  remove: 'remove',
  modularEmpty:
    'Open the destination vector and the parts of the standard, or shelve them from a digest in the Cloning tab, then choose the standard they were made for.',
  standard: 'Standard',
  modularTube: 'Documents in the plan',
  positions: 'Positions',
  partPositions: 'Part positions',
  positionOf: 'Position of {{name}}',
  detected: 'Detected: {{role}}',
  leaveOut: 'Leave out',
  notPlaced:
    'Not placed: {{names}}. Their ends match no position of {{standard}} with {{enzyme}}; set one by hand, or leave them out.',
  placeParts: 'Place at least a destination and one part.',
  slots: 'Plan slots',
  summary: 'Plan summary',
  products: 'Plan products',
  tooMany: '{{total}} combinations is too many to run; untick parts to get under 500.',
  summaryCount_one: '1 combination: {{formed}} assemble{{failed}}.',
  summaryCount_other: '{{count}} combinations: {{formed}} assemble{{failed}}.',
  failed: ', {{count}} cannot form',
  more: 'and {{count}} more, not listed.',
  assembleLimit: 'Each product opens as a tab; up to {{max}} at once',
  assembleTip: 'Open every product as a new document',
  assembleAll: 'Assemble all {{count}}',
  standards: {
    'moclo-plant': 'MoClo plant common syntax',
    ytk: 'Yeast Toolkit (YTK)',
  },
  positionNames: {
    'Promoter + 5′UTR': 'Promoter + 5′UTR',
    Promoter: 'Promoter',
    'CDS N-terminal part': 'CDS N-terminal part',
    'CDS C-terminal part': 'CDS C-terminal part',
    '3′UTR + terminator': '3′UTR + terminator',
    'Type 1': 'Type 1',
    'Type 2': 'Type 2',
    'Type 3': 'Type 3',
    'Type 3a': 'Type 3a',
    'Type 3b': 'Type 3b',
    'Type 4': 'Type 4',
    'Type 4a': 'Type 4a',
    'Type 4b': 'Type 4b',
    'Type 234': 'Type 234',
    'Type 5': 'Type 5',
    'Type 6': 'Type 6',
    'Type 7': 'Type 7',
    'Type 8': 'Type 8',
    'Type 8a': 'Type 8a',
    'Type 8b': 'Type 8b',
    'Type 678': 'Type 678',
  },
  fidelityTitle: 'Import a fidelity table',
  fidelityIntro:
    'A ligase end-joining table says how often each pair of overhangs is joined, measured rather than assumed. PlasmidPop does not ship one: the published tables are not ours to pass on. Get the one for your ligase and conditions — the supporting information of a ligase-fidelity paper, or your ligase supplier’s own tool — and open it here.',
  matrixFormat:
    'An Excel workbook (.xlsx) as published, or the table saved as CSV or tab-separated text. It should be a square matrix: a first row of overhangs, then one row per overhang, each cell a count. It is read in your browser and never uploaded.',
  dropTable: 'or drop the table here',
  matrixSummary: '{{label}}: {{ends}} overhangs of {{length}} bases, {{events}} ligations counted.',
  done: 'Done',
  requestTable:
    '<importTable>Import a ligase fidelity table</importTable> to score these overhangs by measured end-joining rather than by the design rules alone.',
  notScored: 'Fidelity not scored',
  ambiguousPair: '{{a}} and {{b}}',
  ambiguous_one: '{{pairs}} can be the same junction, so the parts there can go in either order.',
  ambiguous_other:
    '{{pairs}} can each be the same junction, so the parts there can go in either order.',
  fidelity: 'Fidelity {{score}}',
  fidelitySource_one: 'by {{label}}, over 1 junction',
  fidelitySource_other: 'by {{label}}, over {{count}} junctions',
  worst: 'Worst overhang pairs',
  selfJoined: 'joins a copy of itself in {{rate}} of its ligations',
  misJoined: 'mis-joins in {{rate}} of its ligations',
  noneWorst: 'No pair mis-joins in as much as {{rate}} of its ligations.',
  unknownEnds: 'Not scored: {{ends}} — the table covers overhangs of {{length}} bases.',
  tableActions:
    'Measured end-joining, not a prediction of your reaction: it is the table’s ligase, temperature and time. <change>Import another</change> or <forget>forget this one</forget>.',
  diagnostics: {
    emptyDigest:
      'Nothing to assemble: no piece of the {{enzymes}} digest kept two sticky ends and lost its {{site}}.',
    missingNext:
      'No part starts with the overhang {{end}} left by {{source}}. {{remaining}} of {{total}} parts were never reached.',
    ambiguousDirection:
      'The overhang {{end}} lets the next part go in either way round, so the assembly is ambiguous.',
    ambiguousPartners:
      'The overhang {{end}} fits {{parts}} parts, so the assembly is ambiguous. Golden Gate needs each overhang to be unique.',
    openCircle:
      'The parts do not close into a circle: {{end}} does not meet {{start}} at the start.',
    ambiguityCode:
      '{{end}} has an ambiguity code, so it pairs with every overhang it could stand for.',
    palindromic:
      '{{end}} is its own reverse complement, so a part can join a copy of itself back to front.',
    duplicate: '{{a}} stands at two junctions, so the parts at those junctions can swap.',
    ambiguousEnds:
      '{{a}} and {{b}} can be the same overhang, so the parts at those junctions can swap.',
    reverseMatch: '{{a}} pairs with {{b}} turned around, so the parts at those junctions can swap.',
    reverseNear:
      '{{a}} is one base from {{b}} turned around ({{reverse}}), so a ligase may join them.',
    nearEnds: '{{a}} and {{b}} differ at one base, so a ligase may join one in place of the other.',
    insertSites:
      '{{name}} has {{amount}} {{kind}} site annotated. A {{reaction}} needs two, flanking the DNA to move; annotate them, or open a file that does.',
    vectorSites:
      '{{name}} has {{amount}} {{kind}} site annotated. A {{reaction}} needs two, flanking the cassette they replace.',
    tooManySites:
      'More than two sites of a kind: this runs one pair at a time, so a multisite reaction has to be done a fragment at a time.',
    unmatchedSites:
      'The sites do not pair: {{insert}} has {{a}} and {{b}}, {{vector}} has {{c}} and {{d}}. Each number recombines only with its own.',
    duplicateSite:
      '{{insert}} carries {{site}} twice. The two sites must differ, or the reaction has no direction and the insert can go in either way round.',
    siteStrands:
      "{{a}} and {{b}} of {{insert}} do not lie the same way round as their partners in {{vector}}: one pair is on the same strand and the other on opposite strands, which is not an exchange of the DNA between them. Check the sites' strands.",
    siteCore:
      '{{site}} of {{insert}} and its partner in {{vector}} share no core of {{min}} bases, so they would not recombine. Check they are the sites they are labelled as.',
    adjustedClone:
      "The att sites of {{name}} are both drawn on one strand, so they do not say which piece moves, and their numbering would have made the clone the circle with the ccdB gene. The other circle is given as the clone instead: check the sites' strands if that is not what you expect.",
    unexpectedCcdb:
      'The circle the sites make the {{clone}} clone carries a feature named ccdB and the other one does not, which is the wrong way round for a Gateway reaction: check that the att sites of {{name}} are numbered and drawn the way its map says, since they are what says which piece moves.',
    ccdBByproduct:
      'The ccdB cassette of {{name}} leaves on the byproduct, so {{clone}} clone that grows in an ordinary strain is the one you want; a ccdB-resistant strain (DB3.1) grows both.',
    shortCore:
      'One pair shares only {{size}} bases, shorter than a full att core: check the sites are annotated over their whole length.',
    fusionFrame:
      '{{before}} and {{after}} are {{gap}} bases apart across {{site}}, which is not a multiple of three, so the fusion is out of frame.',
  },
  gapAfter: 'Nothing follows {{name}}: no slot starts with {{end}}.',
  gapBefore: 'Nothing precedes {{name}}: no slot ends with {{end}}.',
};

export default {
  unplaced: 'Not on this sequence',
  unplacedHint: 'Kept with the record and saved as read; they have no base here to draw.',
  removeAt: 'Remove {{name}} at {{location}}',
  featureName: 'Feature name',
  updateTranslationTip: 'Replace the stored /translation with the protein these bases give',
  removeTranslationTip: 'Remove the stored /translation; the protein is still shown from the bases',
  updateTranslation: 'Update /translation',
  removeTranslation: 'Remove /translation',
  proteinOwnTip: "Download this CDS's protein as a protein FASTA file (.faa)",
  proteinTip_one:
    'Download the protein of the CDS inside this {{type}} as a protein FASTA file (.faa)',
  proteinTip_other:
    'Download the proteins of the {{count, number}} CDS inside this {{type}} as one protein FASTA file (.faa), a record each',
  proteinMany: 'Download protein ({{count, number}} CDS)',
  proteinSingle: 'Download protein',
  groupTranscripts:
    'Drawn in the views as one row of {{count, number}} transcripts; click the row again to open it.',
  groupCopies_one:
    'Drawn in the views as one bar with 1 other feature of this type on these bases.',
  groupCopies_other:
    'Drawn in the views as one bar with {{count, number}} other features of this type on these bases.',
  onlyTranscriptTip:
    'Draw this transcript alone in the views, with the CDSs and peptides it can carry; the others stay in the document, and Format ▸ Transcripts brings them back',
  onlyTranscript: 'Show only this transcript',
  removeTranscriptsTip:
    'Keep this one and remove the others from the document, with the CDSs and peptides only they can carry (what Show only this transcript leaves out); Undo puts them back',
  removeCopiesTip: 'Keep this one and remove the others from the document; Undo puts them back',
  removeTranscripts_one: 'Remove the other transcript',
  removeTranscripts_other: 'Remove the other {{count, number}} transcripts',
  removeCopies_one: 'Remove the other copy',
  removeCopies_other: 'Remove the other {{count, number}} copies',
  picked_one:
    'Shown alone in the views: the other {{count, number}} {{gene}} transcript, with the CDSs and peptides only it carries, is left out of the views and this list. Nothing is removed.',
  picked_other:
    'Shown alone in the views: the other {{count, number}} {{gene}} transcripts, with the CDSs and peptides only they carry, are left out of the views and this list. Nothing is removed.',
  showGeneTip: 'Draw every {{gene}} transcript again, and list them here',
  showGene: 'Show all {{count, number}} {{gene}} transcripts',
  removeHiddenTip:
    'Remove what this pick leaves out from the document, the other transcripts with the CDSs and peptides only they can carry; Undo puts them back',
  hidden_one: '1 type hidden in the views; they are still listed here.',
  hidden_other: '{{count, number}} types hidden in the views; they are still listed here.',
  picksBanner:
    'Showing one transcript of {{genes}} in the views; the others, with the CDSs and peptides only they carry, are not listed here either.',
  selectedHidden: 'The selected feature, {{name}}, is not of a type shown here.',
  showType: 'Show {{type}} too',
  emptyFilter: 'No {{types}} features in this list.',
  removeTypeTip:
    'Remove every {{type}} feature listed here, hidden types included; Undo puts them back',
  removeAllType: 'Remove all {{count, number}}',
  problem: {
    'unknown-table':
      '/transl_table={{value}} is not a genetic code NCBI uses, so the standard code was used.',
    'unused-exception':
      '/transl_except={{value}} names no codon of this feature that could be read, so the genetic code was used there.',
    length:
      "the file's /translation is {{stored, number}} aa, the sequence gives {{computed, number}}.",
    residue_one:
      "the file's /translation differs from the sequence at residue {{position, number}}: the file says {{stored}}, the sequence gives {{computed}}.",
    residue_other:
      "the file's /translation differs from the sequence at {{count, number}} residues, the first at {{position, number}}: the file says {{stored}}, the sequence gives {{computed}}.",
  },
};

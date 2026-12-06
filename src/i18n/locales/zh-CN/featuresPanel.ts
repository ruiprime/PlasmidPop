export default {
  unplaced: '不在此序列上的元件',
  unplacedHint: '这些元件会按原记录保存，在当前序列上没有可绘制的位置。',
  removeAt: '移除 {{location}} 处的 {{name}}',
  featureName: '元件名称',
  updateTranslationTip: '用当前碱基序列翻译得到的蛋白质替换已保存的 /translation',
  removeTranslationTip: '移除已保存的 /translation，仍根据当前碱基显示蛋白质序列',
  updateTranslation: '更新 /translation',
  removeTranslation: '移除 /translation',
  proteinOwnTip: '将此 CDS 的蛋白质序列下载为 FASTA 文件（.faa）',
  proteinTip_one: '将此 {{type}} 内的 CDS 蛋白质序列下载为 FASTA 文件（.faa）',
  proteinTip_other:
    '将此 {{type}} 内 {{count, number}} 个 CDS 的蛋白质序列下载为一个 FASTA 文件（.faa），每条序列单列一条记录',
  proteinMany: '下载蛋白质序列（{{count, number}} 个 CDS）',
  proteinSingle: '下载蛋白质序列',
  groupTranscripts: '{{count, number}} 个转录本合并显示为一行；再次点击该行可展开。',
  groupCopies_one: '此元件与相同位置的另外 1 个同类型元件合并显示为一条。',
  groupCopies_other: '此元件与相同位置的另外 {{count, number}} 个同类型元件合并显示为一条。',
  onlyTranscriptTip:
    '在视图中仅显示此转录本及其可包含的 CDS 和肽。其他转录本仍保存在文档中，可通过“格式 › 转录本”恢复显示。',
  onlyTranscript: '仅显示此转录本',
  removeTranscriptsTip: '保留此转录本，移除其他转录本及其独有的 CDS 和肽。“撤销”可恢复它们。',
  removeCopiesTip: '保留此元件并从文档中移除其他副本。“撤销”可恢复它们。',
  removeTranscripts_one: '移除另一个转录本',
  removeTranscripts_other: '移除其余 {{count, number}} 个转录本',
  removeCopies_one: '移除另一个副本',
  removeCopies_other: '移除其余 {{count, number}} 个副本',
  picked_one:
    '当前仅显示此转录本。{{gene}} 的其余 {{count, number}} 个转录本及其独有的 CDS 和肽在视图和列表中隐藏，文档仍保留这些元件。',
  picked_other:
    '当前仅显示此转录本。{{gene}} 的其余 {{count, number}} 个转录本及其独有的 CDS 和肽在视图和列表中隐藏，文档仍保留这些元件。',
  showGeneTip: '在视图和此列表中重新显示 {{gene}} 的所有转录本',
  showGene: '显示 {{gene}} 的全部 {{count, number}} 个转录本',
  removeHiddenTip: '从文档中移除被隐藏的其他转录本及其独有的 CDS 和肽。可通过“撤销”恢复。',
  hidden_one: '视图中已隐藏 1 种元件类型。此列表仍显示这些元件。',
  hidden_other: '视图中已隐藏 {{count, number}} 种元件类型。此列表仍显示这些元件。',
  picksBanner:
    '每个基因（{{genes}}）在视图中仅显示一个转录本。其他转录本及其独有的 CDS 和肽也在此列表中隐藏。',
  selectedHidden: '所选元件 {{name}} 的类型不在当前筛选范围内。',
  showType: '同时显示 {{type}}',
  emptyFilter: '此列表中没有 {{types}} 类型的元件。',
  removeTypeTip: '从文档中移除此列表的所有 {{type}} 元件，包括视图中隐藏的元件。可通过“撤销”恢复。',
  removeAllType: '移除全部 {{count, number}} 个',
  problem: {
    'unknown-table': '/transl_table={{value}} 不对应 NCBI 的遗传密码表，已使用标准遗传密码。',
    'unused-exception':
      '/transl_except={{value}} 未指向此元件中可读取的密码子，该处已按遗传密码表翻译。',
    length:
      '文件中的 /translation 长 {{stored, number}} aa，按当前序列翻译为 {{computed, number}} aa。',
    residue_one:
      '文件中的 /translation 与序列翻译结果在第 {{position, number}} 个残基处不同：文件记录为 {{stored}}，序列翻译为 {{computed}}。',
    residue_other:
      '文件中的 /translation 与序列翻译结果有 {{count, number}} 个残基不同。首处位于第 {{position, number}} 个残基：文件记录为 {{stored}}，序列翻译为 {{computed}}。',
  },
};

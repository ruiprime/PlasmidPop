// Display names only. Counts, tool versions, issue numbers and scores are read
// from the same validation records used by the English guide.
/** @type {Record<string, string>} */
const areas = {
  restriction: '限制酶与切点',
  digest: '酶切、连接与跨原点切点',
  blunt: '平末端',
  'cloning-ends': '限制性克隆末端',
  pcr: 'PCR 产物',
  assembly: '组装预览',
  'batch-golden-gate': '批量 Golden Gate 组装',
  'batch-recipes': '批量片段末端分析',
  gateway: 'Gateway 反应',
  editing: '序列编辑与注释坐标',
  translation: '遗传密码与翻译',
  cds: 'CDS 翻译',
  genbank: 'GenBank 读写',
  writers: '导出文件的兼容性',
  fastq: 'FASTQ 读取',
  abif: 'AB1 峰图读取',
  snapgene: 'SnapGene 文件读取',
  'ncbi-region': 'NCBI 区间导入',
  seguid: 'SEGUID 校验和',
  tm: '熔解温度',
  'hairpin-dimer': '引物发卡与二聚体',
  'primer-pairs': '引物对',
  alignment: '双序列比对与读段定位',
  msa: '多序列比对',
  crispr: 'CRISPR 位点',
  'detect-features': '元件识别',
  'sanger-assembly': 'Sanger 读段组装',
};
// Within each area, reference labels follow the versioned entries in the validation registry.
/** @type {Record<string, readonly string[]>} */
const references = {
  restriction: ['Biopython Bio.Restriction（内置的 REBASE 数据）'],
  digest: ['pydna Dseq', 'Biopython Bio.Restriction（原点处的切点标记）'],
  blunt: ['pydna'],
  'cloning-ends': ['Biopython Bio.Restriction', 'pydna'],
  pcr: ['理论产物与 pydna amplify.pcr'],
  assembly: ['pydna Assembly'],
  'batch-golden-gate': ['pydna', 'Biopython Bio.Restriction'],
  'batch-recipes': ['pydna', 'Biopython Bio.Restriction'],
  gateway: ['pydna gateway_assembly'],
  editing: ['Biopython、pydna 与逐碱基核对模型'],
  translation: ['Biopython CodonTable 与 Seq.translate'],
  cds: ['NCBI 记录的翻译注释', 'Biopython'],
  genbank: ['Biopython SeqIO'],
  writers: ['Biopython GenBank 和 SnapGene 读取器'],
  fastq: ['Biopython SeqIO FASTQ'],
  abif: ['Biopython SeqIO ABI'],
  snapgene: ['Biopython SeqIO SnapGene'],
  'ncbi-region': ['NCBI efetch / Biopython Entrez'],
  seguid: ['seguid', 'pydna Dseq.seguid'],
  tm: ['primer3-py', 'Biopython Tm_NN'],
  'hairpin-dimer': ['primer3-py'],
  'primer-pairs': ['Primer3 / primer3-py'],
  alignment: ['Biopython PairwiseAligner'],
  msa: ['MAFFT'],
  crispr: ['Biopython SeqUtils'],
  'detect-features': ['pLannotate'],
  'sanger-assembly': ['从已知序列生成的模拟读段'],
};

/** @type {Record<string, string>} */
const units = {
  'CDS features': 'CDS 元件',
  'CDS reading-frame checks': 'CDS 阅读框检查',
  'Gibson assemblies': 'Gibson 组装',
  'Golden Gate assemblies': 'Golden Gate 组装',
  'NCBI fixture records': 'NCBI 记录',
  PCRs: 'PCR 案例',
  'blunted and closed vectors': '平端闭环载体',
  'bundled enzymes checked against REBASE': '与 REBASE 核对的内置酶',
  'chromatogram files': '峰图文件',
  circles: '环状分子',
  'circular read placements': '环状读段定位',
  'circular read scores': '环状读段评分',
  'controls (wrong constructs refused, right one accepted)': '对照案例',
  'cut-label checks at the origin': '原点切点标注',
  'destinations with their rows': '目标载体',
  'digest-and-ligate cases': '酶切与连接案例',
  'digests of random circles with a cut at the origin': '原点处有切点的随机环状序列',
  'digests of real plasmids': '质粒酶切案例',
  duplexes: '双链分子',
  'enzymes in the panel': '面板中的酶',
  'features of the region': '区间内元件',
  'files that must be refused': '应拒绝的文件',
  'fixture files': '测试文件',
  'genetic codes, each on every codon': '逐密码子核对的遗传密码表',
  'guides compared': '参与比较的向导序列',
  'hand-written records': '手写记录',
  'insert stretches': '插入区段',
  ligations: '连接案例',
  'long pairs through the banded path': '带状比对长序列对',
  'of our pairs judged by Primer3': '经 Primer3 评估的引物对',
  'overlap-primer designs': '重叠引物案例',
  'pairs built against the band': '带宽边界案例',
  'pairs, global and local': '全局与局部比对序列对',
  'primer pairs': '引物对',
  primers: '引物',
  'primers (hairpin and self-dimer)': '发卡与自身二聚体案例',
  'primers (hairpin melting temperature)': '发卡熔解温度案例',
  'protein effects across the origin': '跨原点的蛋白质影响',
  'random records': '随机记录',
  'range deletions': '区间删除',
  reactions: '反应',
  'reads across the origin, single and batch paths': '跨原点的单条和批量读段',
  'region copies': '区间复制',
  'rows judged': '已核对的数据行',
  'salt and primer conditions': '盐与引物条件',
  'sequences cut with a panel of enzymes': '按多种酶核对的序列',
  'sequences searched': '已检索序列',
  'simulated sets': '模拟数据集',
  'single edits': '单次编辑',
  'single-stranded sequences': '单链序列',
  'sticky-ended fragments': '黏性末端片段',
  templates: '模板',
  'valid files': '有效文件',
  'variants of one file': '同一文件的变体',
  vectors: '载体',
  'vectors with their rows': '含数据行的载体',
  'whole plasmids': '完整质粒',
  'whole-sequence translations': '全序列翻译',
  'yeast assemblies': '酵母组装',
  'yeast repeat-warning cases': '酵母组装重复序列提示',
};

/** @param {ReturnType<typeof import('./validationTools.mjs').buildValidation>} data */
export function renderChineseValidation(data) {
  const lines = [
    '## 各功能的验证数据',
    '',
    '每行按测试类型列出当前收录的案例数。不同类型的计数单位可能不同。',
    '',
    '| 功能 | 参照工具或数据 | 案例数 | 已记录的差异 |',
    '| --- | --- | --- | --- |',
  ];
  for (const area of data.areas) {
    const tools = area.oracles.map((entry, i) => {
      const name = references[area.id]?.[i] ?? entry.name;
      return entry.version ? name + ' ' + entry.version : name;
    });
    const counts = area.counts.map(
      ({ n, unit }) => `${units[unit] ?? unit} ${n.toLocaleString('zh-CN')}`,
    );
    const issues = [...new Set(area.deviations.map((d) => d.issue).filter((n) => n !== null))];
    const links = issues.map(
      (n) => `[#${n}](https://github.com/BooneAndrewsLab/PlasmidPop/issues/${n})`,
    );
    lines.push(
      `| ${areas[area.id] ?? area.title} | ${tools.join('、')} | ${counts.join('、') || '未单列案例数'} | ${[String(area.deviations.length), ...links].join(' ')} |`,
    );
  }
  const m = data.mutation;
  lines.push('', '## 软件变异测试', '');
  if (m.score === null || m.counts === null) {
    lines.push('当前版本尚未记录变异测试分数。');
  } else {
    lines.push(
      `已记录分数为 **${m.score.toFixed(2)}%**。` +
        (m.date ? `测试日期为 ${m.date}。` : '') +
        (m.appVersion ? `对应软件版本为 ${m.appVersion}。` : ''),
      '',
      '| 测试结果 | 数量 |',
      '| --- | --- |',
    );
    for (const [status, label] of Object.entries({
      Killed: '被测试检出的变更',
      Timeout: '超时',
      Survived: '测试未检出',
      NoCoverage: '测试未覆盖',
      Ignored: '按规则忽略',
      RuntimeError: '运行错误',
    })) {
      lines.push(`| ${label} | ${(m.counts[status] ?? 0).toLocaleString('zh-CN')} |`);
    }
    lines.push(
      '',
      '分数按检出数除以检出与未检出数量之和计算。检出数包含超时，未检出数包含未覆盖。',
    );
  }
  return lines.join('\n');
}

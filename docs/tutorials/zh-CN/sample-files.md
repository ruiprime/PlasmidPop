# 示例文件

这里列出教程随附的 **51 个合成示例文件**。点击文件名即可下载，在 PlasmidPop 中选择**文件 → 打开文件…**或把文件拖入窗口。每篇教程会说明需要哪些文件和打开顺序。比对练习中的查询文件应放进比对面板，这样当前文档仍然是参考序列。

GenBank 文件的长度和拓扑取自文件中的 `LOCUS` 行，可以与文档工具栏核对。FASTA 文件按记录出现的顺序列出长度，DNA 用 bp，蛋白质用 aa（氨基酸残基）。FASTA 不记录环状或线性拓扑。

## 酶切与连接

查看教程：[酶切与 PCR 入门](digest-pcr.md)、[片段连接](ligation.md)。

| 下载文件                                                | 文件记录       | 用途                                                                  |
| ------------------------------------------------------- | -------------- | --------------------------------------------------------------------- |
| [pLig-Vector.gb](../files/pLig-Vector.gb)               | 2,664 bp，环状 | 示例载体。图谱中可找到启动子、MCS、终止子、反链上的 `AmpR` 和 `ori`。 |
| [Insert-EcoRI-BamHI.gb](../files/Insert-EcoRI-BamHI.gb) | 819 bp，线性   | 连接练习的标准插入片段，含编码元件 `synthORF1`。                      |
| [Insert-PstI-BamHI.gb](../files/Insert-PstI-BamHI.gb)   | 819 bp，线性   | 与标准片段带有相同的 `synthORF1`。用于查看末端不匹配时的提示。        |
| [Insert-EcoRI-EcoRI.gb](../files/Insert-EcoRI-EcoRI.gb) | 819 bp，线性   | 带有相同 `synthORF1`，两端相同，用于练习 3 的结果对照。               |

## Golden Gate

查看教程：[单片段 Golden Gate](golden-gate.md)、[多片段 Golden Gate 和警告](golden-gate-parts.md)。

| 下载文件                                                                    | 文件记录       | 用途                                                         |
| --------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------ |
| [pGG-Expression.gb](../files/pGG-Expression.gb)                             | 2,857 bp，环状 | 单片段练习的载体。查看启动子、`lacZ-dropout`、终止子等注释。 |
| [GG-gene.gb](../files/GG-gene.gb)                                           | 702 bp，线性   | 单片段练习的编码元件 `synthGene`。                           |
| [pGG-Destination.gb](../files/pGG-Destination.gb)                           | 2,647 bp，环状 | 多片段练习的目标载体，图谱标有 `lacZ-dropout` 区域。         |
| [GG-prom.gb](../files/GG-prom.gb)                                           | 106 bp，线性   | 第一个片段，含启动子注释。                                   |
| [GG-cds.gb](../files/GG-cds.gb)                                             | 623 bp，线性   | 第二个片段，含编码元件 synthCDS。                            |
| [GG-tag.gb](../files/GG-tag.gb)                                             | 55 bp，线性    | 第三个片段，含标签元件 synthTag。                            |
| [GG-term.gb](../files/GG-term.gb)                                           | 96 bp，线性    | 第四个片段，含终止子注释。                                   |
| [GG-broken-internal-BsaI.gb](../files/GG-broken-internal-BsaI.gb)           | 54 bp，线性    | 组装报告中出现内部识别位点提示的对照。                       |
| [GG-broken-duplicate-overhang.gb](../files/GG-broken-duplicate-overhang.gb) | 55 bp，线性    | 突出端重复、顺序无法唯一确定的对照。                         |
| [GG-warn-tag.gb](../files/GG-warn-tag.gb)                                   | 55 bp，线性    | 带有配对警告的替代标签片段。                                 |
| [GG-warn-terminator.gb](../files/GG-warn-terminator.gb)                     | 96 bp，线性    | 与替代标签一同出现在警告示例中的终止子。                     |

## 模块化克隆

查看教程：[模块化克隆](modular.md)。

| 下载文件                                              | 文件记录       | 用途                                                                   |
| ----------------------------------------------------- | -------------- | ---------------------------------------------------------------------- |
| [MC-L1-Destination.gb](../files/MC-L1-Destination.gb) | 1,572 bp，环状 | 一级目标载体。图谱标有 `lacZ-dropout`，在工作台中用于查看位置表。      |
| [MC-L0-Promoter-A.gb](../files/MC-L0-Promoter-A.gb)   | 96 bp，线性    | 启动子位置的 A 版本。                                                  |
| [MC-L0-Promoter-B.gb](../files/MC-L0-Promoter-B.gb)   | 116 bp，线性   | 启动子位置的 B 版本。                                                  |
| [MC-L0-CDS-A.gb](../files/MC-L0-CDS-A.gb)             | 326 bp，线性   | 编码区位置的 A 版本。                                                  |
| [MC-L0-CDS-B.gb](../files/MC-L0-CDS-B.gb)             | 386 bp，线性   | 编码区位置的 B 版本。                                                  |
| [MC-L0-Terminator.gb](../files/MC-L0-Terminator.gb)   | 92 bp，线性    | 与不同启动子及编码区组合的终止子。                                     |
| [MC-wrong-position.gb](../files/MC-wrong-position.gb) | 106 bp，线性   | 元件标为 `synthetic Type 3 part`，在本例所选标准下显示为未分配的位置。 |

## Gibson 组装

查看教程：[Gibson 组装](gibson.md)。

| 下载文件                                        | 文件记录       | 用途                                                                    |
| ----------------------------------------------- | -------------- | ----------------------------------------------------------------------- |
| [GB-Vector.gb](../files/GB-Vector.gb)           | 1,506 bp，线性 | 已经线性化的载体文档，带有启动子、终止子及 `ori` 注释。                 |
| [GB-Insert1.gb](../files/GB-Insert1.gb)         | 508 bp，线性   | 含 synthDomainA 和 linker 元件的第一个插入片段。                        |
| [GB-Insert2.gb](../files/GB-Insert2.gb)         | 449 bp，线性   | 含 synthDomainB 元件的第二个插入片段。                                  |
| [GB-bad-Insert2.gb](../files/GB-bad-Insert2.gb) | 449 bp，线性   | 同样含 `synthDomainB`，与正常第二片段等长，用于查看片段顺序中断的报告。 |

## In-Fusion 与 NEBuilder

查看教程：[In-Fusion 与 NEBuilder](in-fusion.md)。

| 下载文件                                | 文件记录       | 用途                                      |
| --------------------------------------- | -------------- | ----------------------------------------- |
| [pIF-Vector.gb](../files/pIF-Vector.gb) | 1,446 bp，环状 | 带启动子、终止子和 `ori` 注释的载体文档。 |
| [IF-gene.gb](../files/IF-gene.gb)       | 603 bp，线性   | 带 `synthProt` 编码元件的文档。           |

## 重叠延伸 PCR

查看教程：[重叠延伸 PCR](overlap-pcr.md)。

| 下载文件                                  | 文件记录     | 用途                                                              |
| ----------------------------------------- | ------------ | ----------------------------------------------------------------- |
| [OE-Promoter.gb](../files/OE-Promoter.gb) | 260 bp，线性 | 含启动子注释的第一个模板。                                        |
| [OE-Gene.gb](../files/OE-Gene.gb)         | 660 bp，线性 | 含 synthGene 编码元件的第二个模板。                               |
| [OE-Tag.gb](../files/OE-Tag.gb)           | 169 bp，线性 | 含 synthTag 标签的第三个模板。                                    |
| [OE-bad-Tag.gb](../files/OE-bad-Tag.gb)   | 170 bp，线性 | 标签对照，比正常 `OE-Tag` 长 1 bp，用来辨认融合预览的阅读框警告。 |

## Gateway 重组

查看教程：[Gateway 重组](gateway.md)。

| 下载文件                                    | 文件记录       | 用途                                                     |
| ------------------------------------------- | -------------- | -------------------------------------------------------- |
| [GW-Insert.gb](../files/GW-Insert.gb)       | 422 bp，线性   | 带有 attB 注释的教学底物。                               |
| [GW-pDONR.gb](../files/GW-pDONR.gb)         | 1,390 bp，环状 | 供体载体。图谱中可辨认供体位点和标记区域。               |
| [GW-pDEST.gb](../files/GW-pDEST.gb)         | 1,837 bp，环状 | 目标载体。启动子和终止子分列目标位点两侧。               |
| [GW-bad-pDEST.gb](../files/GW-bad-pDEST.gb) | 1,837 bp，环状 | 与目标载体等长，位点标记有一处不同，用来观察不匹配提示。 |

## 酵母组装

查看教程：[酵母组装](yeast-assembly.md)。

| 下载文件                                              | 文件记录       | 用途                                                    |
| ----------------------------------------------------- | -------------- | ------------------------------------------------------- |
| [YA-Vector.gb](../files/YA-Vector.gb)                 | 2,217 bp，环状 | 图谱带有 `URA3`、`CEN6`、`ARSH4` 等注释的酵母载体示例。 |
| [YA-Insert1.gb](../files/YA-Insert1.gb)               | 240 bp，线性   | 含启动子的第一个插入片段。                              |
| [YA-Insert2.gb](../files/YA-Insert2.gb)               | 460 bp，线性   | 含编码元件和终止子的第二个插入片段。                    |
| [YA-repeat-Insert2.gb](../files/YA-repeat-Insert2.gb) | 460 bp，线性   | 显示共有区域重复警告的对照。                            |
| [YA-short-Insert2.gb](../files/YA-short-Insert2.gb)   | 445 bp，线性   | 显示较短重叠区提示的对照。                              |
| [YA-gene.gb](../files/YA-gene.gb)                     | 450 bp，线性   | 单独的 synthProt 插入来源文档。                         |

## 定点突变与批量输入

查看教程：[定点突变](mutagenesis.md)、[批量引物与插入片段](batch-primers.md)。 `SDM-Template.gb` 也用于[酶切与 PCR 入门](digest-pcr.md)。

| 下载文件                                    | 文件记录       | 用途                                                                     |
| ------------------------------------------- | -------------- | ------------------------------------------------------------------------ |
| [SDM-Template.gb](../files/SDM-Template.gb) | 1,241 bp，环状 | 定点突变与 PCR 共用的模板，图谱中可辨认 `synthORF` 与 `AT-rich spacer`。 |
| [BP-Plasmid.gb](../files/BP-Plasmid.gb)     | 923 bp，环状   | 用于查看批量结果表的模板，带 `synthORF` 和 `ori` 注释。                  |

## 序列与蛋白质比对

查看教程：[序列与蛋白质比对](align.md)。

| 下载文件                                        | 文件记录               | 用途                                                                           |
| ----------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------ |
| [AL-Plasmid.gb](../files/AL-Plasmid.gb)         | 480 bp，环状           | 读段及多克隆比对的参考。图谱标出启动子、`synthORF` 和终止子。                  |
| [AL-Read.fasta](../files/AL-Read.fasta)         | 1 条，100 bp           | 记录 `AL-Read`。与参考作反向比对时有一个不同的碱基。FASTA 不携带质量值。       |
| [AL-Clones.fasta](../files/AL-Clones.fasta)     | 3 条，480、480、477 bp | 依次为 `AL-Clone2`、`AL-Clone3`、`AL-Clone4`。三条序列与参考文档一共形成四行。 |
| [AL-Protein.fasta](../files/AL-Protein.fasta)   | 1 条，60 aa            | 参考蛋白质 `AL-Protein1`。                                                     |
| [AL-Proteins.fasta](../files/AL-Proteins.fasta) | 3 条，60、60、57 aa    | 依次为 `AL-Protein2`、`AL-Protein3`、`AL-Protein4`，用于辨认替换与缺失。       |

## 酶切分析与模拟跑胶

查看教程：[酶切分析与模拟跑胶](enzymes.md)。

| 下载文件                                | 文件记录     | 用途                                                                       |
| --------------------------------------- | ------------ | -------------------------------------------------------------------------- |
| [EN-Plasmid.gb](../files/EN-Plasmid.gb) | 600 bp，环状 | 比较单酶切、双酶切泳道和甲基化标记。图谱有启动子、表达盒、终止子三项注释。 |

## CRISPR 分析

查看教程：[CRISPR 分析](crispr.md)。

| 下载文件                              | 文件记录     | 用途                                                                         |
| ------------------------------------- | ------------ | ---------------------------------------------------------------------------- |
| [CR-Target.gb](../files/CR-Target.gb) | 600 bp，线性 | 带 `synthetic target` 注释的参考文档，用于查看候选列表、图谱位置和警告标记。 |

## 教程中使用的 NCBI 记录

表中的下载链接指向教程随附文件。人胰岛素 `INS`（`NM_000207`）属于 NCBI 的第三方记录，需在应用中通过**文件 → 从 NCBI 打开…**获取。酵母练习中提到的 pRS416、pRS426 和酵母 `ADH1` 也取自外部数据库。打开这些记录需要联网。

第一次使用这些文件时，可先读[开始之前](before-you-start.md)，也可以返回[教程目录](README.md)。

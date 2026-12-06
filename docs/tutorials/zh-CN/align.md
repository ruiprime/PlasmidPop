# 比对测序读段、克隆和蛋白质

把文档作为参考序列，在侧栏 **比对（Align）** 中载入要比较的文件。拖到比对面板或使用面板内的 **Choose file…**，文件会成为比对输入。拖到主窗口则会打开新的文档标签。

## 在质粒上定位一条读段

1. 打开 [AL-Plasmid.gb](../files/AL-Plasmid.gb)，确认当前文档为 480 bp 的环状质粒。在比对面板载入 [AL-Read.fasta](../files/AL-Read.fasta)，点击 **Align**。
2. 摘要显示局部比对、100 列、一致率 99%、无空位，方向为反向互补。选择 **Results → Large view**，可看到参考序列第 230 位只有一处差异，参考为 A，读段为 G。
3. 关闭大图，在结果页将鼠标移到摘要行，图谱会标出读段覆盖的 **181–280**；点击即可选中。这个 FASTA 文件没有碱基质量信息。

## 查看四条序列中的差异

保留同一参考文档，在比对面板载入 [AL-Clones.fasta](../files/AL-Clones.fasta)。选择 **Multiple alignment**，勾选 **Include this document** 后点击 **Align 4 together**。顶部显示一致序列和每列的保守程度。

查看第 **230、250–252、400** 列。第 4 条序列在 250–252 列出现三个短横线，表示这一行相对于其他序列少了三个碱基。切换 **Shading → Base colours** 可以按碱基着色。没有打开参考文档时，也可从 **文件 → 多序列比对…** 直接载入多条记录。

## 比对蛋白质

打开 [AL-Protein.fasta](../files/AL-Protein.fasta)，再在比对面板载入 [AL-Proteins.fasta](../files/AL-Proteins.fasta)。选择第二条蛋白并点击 **Align**，可看到全局比对、60 列、一致率 98% 和得分 339。蛋白质按氨基酸评分；在这个示例里，第 20 位出现替换。把四条蛋白一起比对，另可看到第 30–32 位的缺失以及第 45 位的差异。

## 复制比对中的一块区域

回到四个克隆的比对，在带有缺口的区域跨行查看同一组列。拖选一行中的 12 列，其他行会同步高亮。**Copy** 复制当前行的字母；**Advanced copy…** 可选择全部四行、当前 12 列和 FASTA 格式。检查预览里的短横线是否保留，再复制。要保存整张比对表，可选 **Save aligned FASTA** 或 **Save Clustal**。

详细选项见[序列比对](../../guide/zh-CN/11-align.md)和[蛋白质文档](../../guide/zh-CN/16-proteins.md)。

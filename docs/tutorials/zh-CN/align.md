# 比对测序读段、四个克隆和蛋白质，并复制选区

- **练习结果**　在质粒上定位一条反向读段，找出使一致率降为 99% 的那个碱基。再分别比对四个克隆和四条蛋白质，找出差异列，最后把 12 列选区复制为 FASTA。
- **用时**　约 25 分钟。
- **文件**　[AL-Plasmid.gb](../files/AL-Plasmid.gb)、[AL-Read.fasta](../files/AL-Read.fasta)、[AL-Clones.fasta](../files/AL-Clones.fasta)、[AL-Protein.fasta](../files/AL-Protein.fasta)、[AL-Proteins.fasta](../files/AL-Proteins.fasta)。这些都是可直接下载的合成示例。
- **开始前**　无需先做其他练习。初次使用示例可先读[开始之前](before-you-start.md)。

侧栏的**比对（Align）**把当前文档用作参考。用输入框内的 **Choose file…** 或把文件拖进框内，可以添加待比对的序列，同时保留当前文档标签。在应用主窗口打开文件则会新建标签。每个练习都列出了所用文件，更多选项见[序列比对与读段拼接](../../guide/zh-CN/11-align.md)。

## 练习 1/4　将一条 Sanger 读段比对到质粒 {#exercise-1-of-4-a-sanger-read-against-a-plasmid}

1. 选择**文件 → 打开文件…**，打开 `AL-Plasmid.gb`，关闭其他文档标签。

   > [!NOTE]
   > 当前文档应为 **480 bp** 的环状质粒 `AL-Plasmid`。「元件」列表中有启动子、`synthORF` 和终止子。

2. 点侧栏的**比对**。

   > [!NOTE]
   > 参考栏显示 **Reference: AL-Plasmid, 480 bp, circular**。

3. 在比对面板内点 **Choose file…**，选择 `AL-Read.fasta`。

   > [!NOTE]
   > 输入框下方显示 **From AL-Read.fasta**。

4. 点 **Align**。

   > [!NOTE]
   > 结果为 **Local alignment**（局部比对），得分 **491**，100 列的一致率为 **99%**，含缺口的列数为 **0**。结果采用了输入序列的反向互补序列。

   > [!TIP]
   > 这条读段长 100 bp，不到 480 bp 参考序列的一半，因此系统选择了局部比对。全局比对会把整条质粒都纳入评分。点 **Open Align workspace ›**，可以在 **Options** 中查看当前模式和选择理由。软件试算了两个方向，本例的读段来自对侧链。

5. 点 **Results ›**，再点 **Large view**。

   > [!NOTE]
   > 上面一行是质粒，下面一行是读段。唯一有差异的列位于参考序列第 **230** 位，质粒为 **A**，读段为 **G**。该列落在 CDS `synthORF` 内，显示为红色。

6. 点 **Close** 或按 `Esc` 关闭大视图。回到工作区的 **Results** 页，将鼠标移到写有 **Local alignment**、491 分和 99% 的摘要行上。

   > [!NOTE]
   > 图谱和序列视图会标出读段覆盖的 **181–280** 位。点击这行摘要即可选中该区间。

**完成核对**

- [ ] 摘要显示局部比对、100 列、99% 一致，采用了反向互补序列。
- [ ] 大视图中只有第 230 位有差异，所选范围为 181–280。

AB1 或 FASTQ 测序文件还能提供碱基质量。载入这类读段后可查看低质量末端的修剪，以及按可信度排列的差异。本练习使用的 FASTA 不携带质量值。详见[测序读段与共识](../../guide/zh-CN/11-align.md#测序读段与共识)。

## 练习 2/4　比较四个克隆，找出差异列 {#exercise-2-of-4-four-clones-and-where-they-differ}

`AL-Plasmid` 是第一个克隆。`AL-Clones.fasta` 中还有三个。克隆 2 有一个碱基替换，克隆 3 除了同一处替换还有另一处，克隆 4 缺少三个碱基。

1. 只保留 `AL-Plasmid` 标签，点侧栏的**比对**。
2. 点 **Choose file…**，选择 `AL-Clones.fasta`。

   > [!NOTE]
   > 输入框下方会显示文件名，并提示有 **3 records**。可以只比对当前选中的记录，也可以选 **All records** 逐条比对。

3. 点 **Multiple alignment ›**。

   > [!NOTE]
   > 工作区打开 **Multiple** 页，**Include this document** 已勾选，**Letters are** 为 **Detected (nucleotide)**。按钮显示 **Align 4 together**，因为三条输入记录还要与当前文档一起比对。

4. 点 **Align 4 together**。

   > [!NOTE]
   > 窗口中有四行，共用一组列坐标，依次是 `AL-Plasmid`、`AL-Clone2`、`AL-Clone3` 和 `AL-Clone4`。上方显示共识序列和各列的保守程度。

5. 沿各行找底色没有完全填满的列。

   > [!NOTE]
   > 共有五列。第 **230** 列的克隆 2 和 3 发生替换，第 **250、251、252** 列的克隆 4 显示短横线，第 **400** 列只有克隆 3 发生替换。共识序列与质粒序列一致。

6. 打开 **Shading** 菜单，选择 **Base colours**。

   > [!TIP]
   > 每种碱基有自己的颜色，沿列往下看就能辨认替换。**Save aligned FASTA**、**Save Clustal** 和 **Copy FASTA** 分别用于保存或复制整张比对。

**完成核对**

- [ ] 运行前按钮显示 **Align 4 together**，结果窗口有四行、480 列。
- [ ] 五个非保守列为 230、250–252 和 400。

没有打开文档时，也可以从**文件 → 多序列比对…**在独立窗口中载入相同的记录。点 **Close** 或按 `Esc` 可关闭窗口。若接着做练习 4，请先保留这个窗口。详见[多序列比对](../../guide/zh-CN/11-align.md#多序列比对)。

## 练习 3/4　比对蛋白质 {#exercise-3-of-4-proteins}

1. 关闭比对窗口和 `AL-Plasmid` 文档。选择**文件 → 打开文件…**，打开 `AL-Protein.fasta`。

   > [!NOTE]
   > `AL-Protein1` 以蛋白质文档打开，共 **60 个残基**。

2. 点侧栏的**比对**，在面板内点 **Choose file…**，选择 `AL-Proteins.fasta`。
3. 在输入框下的记录列表中选 `AL-Protein2`，点 **Align**。

   > [!NOTE]
   > 结果为 **Global alignment**（全局比对），得分 **339**，60 列的一致率为 **98%**，含缺口的列数为 **0**。摘要中没有反向互补项。

   > [!TIP]
   > 蛋白质使用 BLOSUM62 替换矩阵评分。第 20 位是唯一的替换，参考为 **N**，另一条为 **L**。蛋白质只需检查一个方向。详见[蛋白质文档](../../guide/zh-CN/16-proteins.md#比对反向翻译和导出)。

4. 点 **Multiple alignment ›**，再点 **Align 4 together**。

   > [!NOTE]
   > **Letters are** 显示 **Detected (protein)**。结果把 `AL-Protein1` 到 `AL-Protein4` 对齐在同一组列中。

5. 找出底色没有完全填满的列。

   > [!NOTE]
   > 共有五列，即第 **20**、**30–32** 和 **45** 列。蛋白质 4 在第 30–32 列有三个缺口。**Save Clustal** 导出的文件在各行下方另有一行标记，用来指出所有蛋白都一致的列。

**完成核对**

- [ ] 成对比对为全局比对，339 分，60 列的一致率为 98%。
- [ ] 多序列比对有四行，五列未完全保守。

若当前打开的是 DNA 质粒，而输入的是这些蛋白质，**Include this document** 会变灰。旁边的提示会说明核酸文档已排除在蛋白质评分之外。

## 练习 4/4　复制比对中的一段区域 {#exercise-4-of-4-copy-a-range-out-of-an-alignment}

先重做练习 2，点 **Align 4 together** 打开四个克隆的比对结果。

1. 找到 `AL-Clone4` 行第 250–252 列的三个缺口。在 `AL-Plasmid` 行，从第一个缺口左侧第 4 列拖到最后一个缺口右侧第 5 列，共选中 12 列。

   > [!NOTE]
   > 其他行的相同 12 列会一起浅色高亮。选区旁的工具条显示 **Copy**、**Advanced copy…** 和 **12 columns**。

2. 点 **Copy**，或按 `Ctrl+C`（macOS 用 `Cmd+C`）。

   > [!NOTE]
   > 提示变为 **Copied**。剪贴板中是当前行的 12 个碱基 `ACCAACGACCGA`。

   > [!TIP]
   > 普通复制只取这一行实际存在的字母，选 `AL-Clone4` 的同一区间会得到 `ACCAACCGA`。用 `Ctrl+Alt+C` 则按屏幕显示复制，缺口保留为 `-`。

3. 点 **Advanced copy…**。
4. 在 **Rows** 中选 **All 4**，让 **Columns** 保持 **Selection (12)**，在 **Format** 中选 **FASTA**。

   > [!NOTE]
   > **Gaps** 选项变灰。预览显示四条记录，其中 `AL-Clone4` 为 `ACCA---ACCGA`。

   > [!TIP]
   > 复制多行会保留缺口，这样每行的同一列仍然对齐。

5. 点面板中的 **Copy**。

   > [!NOTE]
   > 剪贴板应有以下四条 FASTA 记录。
   >
   > ```
   > >AL-Plasmid
   > ACCAACGACCGA
   > >AL-Clone2
   > ACCAACGACCGA
   > >AL-Clone3
   > ACCAACGACCGA
   > >AL-Clone4
   > ACCA---ACCGA
   > ```

**完成核对**

- [ ] 工具条显示 **12 columns**，第一次复制得到 `ACCAACGACCGA`。
- [ ] 高级复制得到四条 FASTA 记录，最后一条有三个短横线。

**Extras** 中的 **Names** 可在纯文本的各行添加序列名。**Coordinates** 可在两种格式中加入列号和残基编号。若要复制全部列，可调整 **Columns**。按一次 `Esc` 关闭面板，再按一次清除选区。[多序列比对](../../guide/zh-CN/11-align.md#多序列比对)

返回[教程目录](README.md)。

## 示例原理 {#how-it-works}

这些文件使用合成序列。`AL-Plasmid` 是 480 bp 的环状质粒，包含 `synthetic promoter`（21–120）、`synthORF`（151–333，共 61 个密码子，含终止密码子）和 `synthetic terminator`（344–403）。`AL-Read` 来自 181–280 位的对侧链，第 230 位由 A 变为 G。克隆 2 在第 230 位发生替换，克隆 3 在第 230 和 400 位发生替换，克隆 4 缺失第 250–252 位。

蛋白质参考有 60 个残基，蛋白质 2 在第 20 位由 N 变为 L，蛋白质 3 还改变了第 45 位。蛋白质 4 缺失原序列的第 31–33 位。由于缺失处前一个残基与缺失的最后一个残基相同，比对可以把同一处缺失显示在第 30–32 列。

- **局部与全局比对**　全局比对覆盖两条序列的首尾，局部比对寻找匹配得最好的区段。短读段与长质粒的比对通常关注后者。
- **一致率（Identity）**　相同字母的列数除以比对总列数。
- **共识序列（Consensus）**　每一列取出现最多的字母。多数行在该列为空时，共识也留空。
- **保守列**　所有序列在这一列都有同一个字母。其他列标出序列之间的差异。

多序列比对采用应用自带的算法。同一批输入在其他软件中可能得到不同的列排布。[比对指南](../../guide/zh-CN/11-align.md#多序列比对)

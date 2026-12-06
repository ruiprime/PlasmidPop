# CRISPR：查看候选、保存元件、核对成对切口和先导编辑结果

- **预计时间**：25 分钟。
- **示例文件**：[CR-Target.gb](../files/CR-Target.gb)。这份线性教学文档长 600 bp，只有一个元件 `synthetic target`。四个练习都从它开始。
- **阅读结果**：从 9 条候选记录中展开详情，把单条或多条记录保存为元件并撤销，在图谱上查看一对切口，再核对先导编辑结果表的两个示例条目。
- **入口**：侧栏的 **CRISPR** 显示核酸酶、候选列表和工作区入口。点 **Open CRISPR workspace ›** 后，**Guides**、**Pairs** 和 **Prime** 分别显示单条候选、成对记录和先导编辑结果。首次导入文件可先读[开始之前](before-you-start.md)。

## 练习 1/4：从候选列表打开一条记录 {#exercise-1-of-4-find-a-guide-and-pick-it}

1. 在 **文件 → 打开文件…** 中选择 `CR-Target.gb`。确认它是当前文档，再打开 **CRISPR** 侧栏。英文示例只打开这一份文件，使搜索范围一致。

   > [!NOTE]
   > 侧栏显示 **9 guides, 5 without flags**，列表里先出现 5 行。每行有链方向箭头、spacer、PAM、GC 比例以及其他匹配的计数。

2. 点 **Open CRISPR workspace ›**。**Guides** 页的标题显示 **5 of 9**。阅读表头有关搜索范围的提示，点 **Got it** 可以收起它。以后把指针停在 **Off-targets up to** 上仍可阅读。

   > [!TIP]
   > 软件在打开的文档中计数。本例只有一份 600 bp 的文档，所以“其他匹配为零”只描述本次查找范围。

3. 点 **Show flagged**。表格从 5 行变成 9 行，其中 4 行带有 **!**。将指针停在标记上，示例中可以见到“其他位置完全匹配”、连续 T 和低 GC 三类提示。其中两行指向同一段重复出现的文字。
4. 展开一条带 **Binds somewhere else exactly** 提示的记录，查看 **Cut**、**GC**、**Specificity** 和 **Flags**。下方 **Other sites** 给出匹配类型、文档名、坐标和方向。再次点同一行收起，再点 **Show flagged** 恢复初始列表。
5. **Spacer contains…** 按文本过滤列表，支持 IUPAC 字母。留意表头的“显示数 / 总数”。英文示例同一次文本检索在隐藏标记行时显示 1 行，在显示标记行时显示 2 行。清空筛选即可回到完整列表。
6. 展开结果核对详情。**Specificity** 是软件根据已搜索记录给出的分数。**Oligos to order** 是单独的输出区，和下一个练习中写入质粒文档的元件是两种不同记录。

**完成检查**

- [ ] 能解释为什么总数始终是 9，而初始列表只有 5 行。
- [ ] 能从一条带标记的记录定位到 **Other sites** 中的第二处匹配。

## 练习 2/4：把单条或多条候选保存为元件 {#exercise-2-of-4-add-guides-as-features}

1. 在 **Guides** 中打开示例的 `guide 266` 记录，点 **Add as feature**。留意 **Added 1 feature** 及其旁边的 **Undo**。
2. 到 **元件** 中找到新加的 `guide 266`。类型为 `misc_feature`，详情显示方向和注释。元件可在这里改名，并随 GenBank 文档保存。
3. 点 **Undo**。元件列表恢复为只有 `synthetic target`。清空 **Spacer contains…**，再在元件列表中选中 `synthetic target`。
4. 回到 **CRISPR**，勾选 **Only cuts in the selection**。选择范围显示为 **231–300**，侧栏现在显示 **2 guides, 2 without flags**。没有选区时这个复选框不可用。
5. 打开工作区，点按钮上写有 **2 listed as features** 的批量添加命令。元件列表中增加 `guide 240`（反向）和 `guide 266`（正向），原来的 `synthetic target` 仍在。
6. 再点一次 **Undo**，这两条元件一起撤销。筛选列表后，批量按钮的数量随可见行数更新。

**完成检查**

- [ ] 单条添加和批量添加分别给出 1 条和 2 条的确认消息。
- [ ] 两次操作都能按原来的批次撤销。

## 练习 3/4：在图谱上查看成对切口 {#exercise-3-of-4-paired-nickases}

1. 取消 **Only cuts in the selection**，从侧栏点 **Paired nickases ›**。工作区切到 **Pairs**。示例初始计数为 5，表格按切口间距离从小到大排列。
2. 对照列名读表。**Forward nick** 和 **Reverse nick** 是两条切口记录，**Apart (bp)** 是间距。最后一列给出突出端的长度与方向。英文示例的五个间距依次为 **12、40、42、71、93 bp**。
3. **Nicks at most (bp) apart** 改变列出的范围。英文的筛选示例把 5 对缩小到 3 对。检查左侧页签计数和表尾计数是否同步。清空筛选框会恢复默认上限。
4. 点第 2 行。序列选区覆盖两个记录，图谱用两个箭头显示它们。该行显示 **40 nt 5′ overhang**。再次点击同一行，或将焦点留在该行按 `Esc`，可以清除选择。
5. 比较 **Nickase** 的两种显示。示例中的配对距离保持一致，切口所在链改变以后，最后一列的 3′、5′ 方向会互换。表格按间距排序，没有为整对记录提供效率评分。

**完成检查**

- [ ] 能用第 2 行在图谱中同时定位两条记录，再清除选择。
- [ ] 能在结果表中分别找到间距、突出端长度和方向。

## 练习 4/4：阅读先导编辑（Prime editing）的候选结果 {#exercise-4-of-4-prime-editing}

1. 点侧栏 **Prime editing ›** 或工作区 **Prime**。初始页有 **Edit at**（位置）、**Replace (bases)**（替换长度）、**With**（替换内容）和 **PBS (nt)** 四个字段。尚无编辑内容时，结果表为空。
2. 对照英文的单碱基示例结果。左侧 **Prime** 计数和表格都显示 **2**。逐列辨认切口位置、与编辑处的距离、PBS 和 RT 模板长度，以及 **PAM changed**。示例第一行的 PAM 状态为 **yes**。
3. 展开第 1 行。详情分开显示 **spacer**、**PBS**、**RT template** 和 **3′ extension**。表头报告长度，展开区显示各部分的内容。收起再展开其他行时，要连同行号和所在链一起核对。
4. 英文示例还展示了两种状态变化。PBS 长度改变时，对应字段会更新；另一个编辑位置则显示 **None of the guides found nicks within 30 bases upstream of the edit**。后者表示这次查询没有候选。
5. 回到序列视图，选中一个碱基，再点 **Use the selection**。**Edit at** 取当前选区的起点，**Replace (bases)** 取选区长度，因此此处应为 **1**。没有选区时按钮变灰。

**完成检查**

- [ ] 能区分尚未填写编辑信息、已有 2 条结果和查询后没有候选这三种状态。
- [ ] 能找到第一条示例记录的 **PAM changed**，并核对从序列视图带回的位置和长度。

## 原理与术语 {#how-it-works}

- **Guide / spacer / PAM**：候选记录包含引导序列及其相邻的 PAM。图谱箭头用于判读所在链。
- **Flag**：**!** 表示命中了软件定义的提示规则。它和 **Specificity** 是两个字段。
- **Nickase**：对一条链形成切口。**Pairs** 表把两个切口一起显示，行号代表一对。
- **pegRNA**：详情区把引导区与 3′ 延伸区分开，延伸区包含 PBS 和 RT 模板。本页列举与所给编辑相符的候选，不预测编辑效率，也不计算 PE3 的第二个切口。

[CRISPR 工作区指南](../../guide/zh-CN/17-crispr.md) · [元件与注释](../../guide/zh-CN/05-features.md) · [返回教程目录](README.md)

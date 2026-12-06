# 批量设计：多行引物与多个插入片段

- **预计时间**：30 分钟。使用宽屏布局中的引物工作区。
- **示例文件**：练习 1–3 使用 [BP-Plasmid.gb](../files/BP-Plasmid.gb)。后两项练习涉及 [GG-gene.gb](../files/GG-gene.gb)、[pGG-Destination.gb](../files/pGG-Destination.gb)、[pLig-Vector.gb](../files/pLig-Vector.gb) 和 [GB-Vector.gb](../files/GB-Vector.gb)。
- **阅读结果**：区分输入错误、计算失败和带警告的成功行，核对板位预览、扫描行、批量产物表与归档文件。
- **相关练习**：[定点突变](mutagenesis.md)、[Golden Gate 多片段示例](golden-gate-parts.md)和[开始之前](before-you-start.md)。

## 练习 1/5：粘贴表格，分别核对输入和计算结果 {#exercise-1-of-5-paste-a-table-and-run-it}

1. 从 **文件 → 打开文件…** 打开 `BP-Plasmid.gb`。确认当前标签为 **BP-Plasmid，923 bp，环状**。元件列表中有 `synthetic promoter`、`synthORF`、`synthetic terminator` 和 `ori`。
2. 到侧栏 **引物 → Design primers…**，在工作区左侧点 **Batch**。页面标题为 **Batch design**，**Method** 显示 **Primer pairs**，**Template** 显示 `BP-Plasmid`，下方是空白的 **Rows** 输入框。软件会记住更改过的设置，可在 **Design → Settings** 查看。
3. 练习表的第一行是列名。可从电子表格复制单元格，也可粘贴用制表符、逗号或分号分隔的文本。用下面三行可以先复现示例里的普通区间结果。

   ```
   name,region
   ORF,synthORF
   promoter,synthetic promoter
   terminator,synthetic terminator
   ```

   > [!TIP]
   > `name` 是行名，忽略大小写后仍须唯一。`region` 可填元件名或坐标范围。`template` 留空时使用页面当前模板。附加列会保留为备注。

4. 点显示就绪行数的 **Design** 按钮。结果按输入顺序逐行出现。前三行在默认设置下分别显示 **483、500、332 bp**。英文完整练习还有一个重复的 `ORF` 名称、一个长度限制无法满足的 `tight` 行，以及一个突变示例 `E4A`。完整练习的结果如下。

   | 输入行     | 提示出现在哪里 | 状态或产物                |
   | ---------- | -------------- | ------------------------- |
   | ORF        | 结果表         | 483 bp                    |
   | promoter   | 结果表         | 500 bp                    |
   | terminator | 结果表         | 332 bp                    |
   | 第二个 ORF | 输入框下       | 与第 2 行重名，这行未运行 |
   | tight      | 结果表         | failed，无产物            |
   | E4A        | 结果表         | 923 bp                    |

5. 点成功行 `ORF`，查看地图上的一对标记和右侧的结果详情。英文完整例中，点 `tight` 显示 **No primer pair meets the criteria for this region**。它的输入格式有效，所设产物上限却小于需覆盖的区间。其他行仍可完成。点 `E4A` 时显示的是修改后的整份质粒长度。

**完成检查**

- [ ] 普通区间的三行各有一项产物，点击行能在图谱中定位。
- [ ] 完整练习的 6 行中，1 行因重名在运行前被拒绝，5 行参加计算，所以报告 **4 rows designed, 1 failed**。中途取消会保留已完成的行。

## 练习 2/5：核对集合检查和孔位次序 {#exercise-2-of-5-the-pool-check-and-the-order-sheet}

1. 在完整示例的结果表下找到 **Pool check**。4 个成功行产生 8 条记录。前两行分别说明名称是否重复、不同名称是否对应相同内容。示例中这两项均无重复。
2. 再看集合层面的两个指标。示例报告 **3** 个较强的交叉二聚体预测，按稳定性排列。Tm 的最低值为 **59.4 °C**，最高值为 **66.6 °C**，跨度为 **7.2 °C**。这些是整个集合的统计，各行的成功或失败仍在上方结果表查看。
3. 打开 **Order sheet…** 预览。标题显示 **8 oligos on 1 plate**。在 **Wells fill → along rows** 下，`ORF fwd` 和 `ORF rev` 依次位于 A1、A2，最后一行 `E4A rev` 位于 A8。
4. 将 **Wells fill** 改为 **down columns**。相同的 8 个名称现在依次排在 A1、B1 至 H1。第 1 个仍是 A1。预览中的板号和孔位与 CSV 中的 `plate`、`well` 对应，首板放满后第 97 项进入第 2 板。

**完成检查**

- [ ] 切换行优先和列优先后，8 个名称不变，板数仍为 1，第二个孔位发生变化。
- [ ] 能区分名称重复与不同名称下内容重复这两种提示。

## 练习 3/5：从编码元件生成扫描行 {#exercise-3-of-5-scan-rows}

1. 点 **Rows** 下方的 **Generate scan rows…**。查看 **Gene**、**To residue**、**From residue** 和 **Through residue**。示例的 **Gene** 为 `synthORF`。两个范围框使用氨基酸残基编号。
2. 查看英文示例对前 6 个残基的扫描结果。第 3 个原本就是丙氨酸，其余 5 个位置各占一行。界面会说明已有表格被替换，列出新行数及跳过的数量。要保留旧表，可在替换前复制。
3. 对照行名中的原残基、位置和目标残基。示例中的编号依次为 **1、2、4、5、6**。这些行都能单独选中、编辑或删除，整批运行最多处理 96 行。示例最终显示 **5 rows designed**，五项结果的长度均为 **923 bp**。

**完成检查**

- [ ] 能从 6 个位置解释 5 行结果，也能指出被跳过的位置。
- [ ] 若界面提示没有编码元件，查看 **Template** 是否仍指向 `BP-Plasmid`。

## 练习 4/5：核对同一载体上的多个 Golden Gate 结果 {#exercise-4-of-5-many-inserts-into-one-vector-golden-gate}

1. 打开 `GG-gene.gb` 和 `pGG-Destination.gb`，查看当前文档和 **Batch** 页的 **Vector**。本例的结果表使用 `pGG-Destination`。**Method** 区域显示当前方法所识别的列，共用的载体信息只在表格上方显示一次。
2. 在示例输入中辨认三种来源。`gene_full` 来自整份模板，`gene_head` 来自模板的一个区间，`mini` 的来源写在本行。另有两行用于演示错误。`lost` 引用未打开的 `nowhere`，出现在输入框下的行号提示内。
3. 核对运行结果。5 条输入中有 4 条进入计算，结果为 **3 rows designed, 1 failed**。

   | 名称      | 状态     | 模拟产物 |
   | --------- | -------- | -------- |
   | gene_full | designed | 3,029 bp |
   | gene_head | designed | 2,630 bp |
   | mini      | warnings | 2,447 bp |
   | badcell   | failed   | —        |

4. 分别展开 `mini` 和 `badcell`。`mini` 有产物并附带警告。后一行显示 **NotAnEnzyme is not in the enzyme set**，没有产物。若页面报告共用载体有问题，消息会列在整批结果上方。
5. 查看归档 **pGG-Destination_constructs.zip** 中的文件清单。成功的三行各有一个同名 GenBank 文件。`badcell` 和 `lost` 都没有文件。批量报告里按产物分段，共用记录在末尾汇总。用 **Open all constructs** 查看时，一次最多开 12 个标签；归档可包含更多文件。产物的 **History → Made from** 可追溯来源。

**完成检查**

- [ ] 能说明为什么有警告的 `mini.gb` 包含在归档中，而另两条异常行没有文件。

## 练习 5/5：在同一组输入上比较方法 {#exercise-5-of-5-the-same-table-another-recipe}

1. 在批量工作区定位 **Rows**、**Method** 和 **Vector**。更换方法时输入表保留，旧结果会清空。先核对方法、载体和输入表，再阅读新的一组结果。
2. 英文示例的 **Restriction sites** 和 **Homology ends** 使用相同的三个有效行名。另一个引用缺失模板的行在两次输入检查中都被排除。

   | 输入行    | Restriction sites，pLig-Vector | Homology ends，GB-Vector |
   | --------- | ------------------------------ | ------------------------ |
   | gene_full | 3,348 bp                       | 2,208 bp                 |
   | gene_head | 2,946 bp                       | 1,806 bp                 |
   | mini      | 2,766 bp                       | 1,626 bp                 |

3. 查看 `mini` 的行内警告，以及工作区在共用载体不符合要求时给出的整批提示。行内消息对应单项结果，整批提示出现在逐行计算开始前。查看记录时保留方法名和载体名，这两项可以解释相同行名为何对应不同长度。

**完成检查**

- [ ] 能找到两种方法下各自的三个产物，并与上一练习的三个 Golden Gate 结果区分。
- [ ] 切换方法后看到空结果区时，能确认输入数据是否仍在 **Rows** 中。

## 工作原理 {#how-it-works}

每条就绪行单独提交给分析任务，按输入顺序计算，页面可继续操作。重复名、越界范围或未找到的模板会在运行前报告。通过输入检查的行仍可能在计算时失败。结果依赖当前输入与设置，运行取消时保留已完成结果，更改设置后会清除旧结果。

[引物工作区](../../guide/zh-CN/10-primers.md) · [模拟克隆与工作台](../../guide/zh-CN/12-cloning.md) · [返回教程目录](README.md)

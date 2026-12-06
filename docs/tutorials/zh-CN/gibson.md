# Gibson 组装

这个示例展示软件怎样从三个已打开的线性文档推断片段顺序，并在产物图谱上标出共有区域。先打开 [GB-Vector.gb](../files/GB-Vector.gb)、[GB-Insert1.gb](../files/GB-Insert1.gb) 和 [GB-Insert2.gb](../files/GB-Insert2.gb)。

## 对照来源、接头和产物

1. 从 **文件 → 工作台** 进入 **Gibson**，在参与组装的文档清单中确认来源和长度。示例载体是已经线性化的文档。
2. 查看 **组装顺序**。显示顺序为 `GB-Vector`、`GB-Insert1`、`GB-Insert2`。把鼠标停在任一接头上，查看它对应的共有序列；闭环处也会单独列出。
3. 查看 **产物预览**。示例显示 **2,379 bp、环状**。两个输入的共有区域在产物中只计算一次，因此最终长度比三个来源长度之和小。
4. 打开产物，在 **元件** 中查看 `synthDomainA`、`linker` 和 `synthDomainB` 的相对位置；然后切回父文档对照原来的注释。

## 当顺序排不出来

[GB-bad-Insert2.gb](../files/GB-bad-Insert2.gb) 是替代第二个插入片段的对照。查看工作台错误中出现的来源名称，以及尚未连接的片段数。这个示例会在排列断开的地方给出原因，也不会显示完整的产物。

要查看带有来源选择与引物摘要的另一种界面，可接着阅读 [In-Fusion 与 NEBuilder](in-fusion.md)。工作台说明见[模拟克隆](../../guide/zh-CN/12-cloning.md)。

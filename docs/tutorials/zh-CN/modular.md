# 模块化克隆（MoClo）

模块化克隆按所选标准给片段分配位置。工作台可以据此列出一个或多个产物。练习可用 [MC-L1-Destination.gb](../files/MC-L1-Destination.gb)、[MC-L0-Promoter-A.gb](../files/MC-L0-Promoter-A.gb)、[MC-L0-CDS-A.gb](../files/MC-L0-CDS-A.gb) 和 [MC-L0-Terminator.gb](../files/MC-L0-Terminator.gb)。

## 从位置表读出一个组合

打开目标载体、启动子 A、CDS A 和终止子文档。进入 **文件 → 工作台 → 模块化克隆**，核对当前标准和目标载体。位置表中列出启动子与 5′ UTR、CDS、3′ UTR 与终止子。查看每个来源文档落在哪一栏；空白的位置可帮助解释为什么目前没有完整产物。

在使用 A 组示例的组合行中，预览为 **1,702 bp、环状**。打开此行对应的产物，在元件面板查找 `synthetic promoter A`、`synthCDS A` 和 `synthetic terminator`，再点击元件查看图谱上的位置。

## 未分配的位置与多个产物

- [MC-wrong-position.gb](../files/MC-wrong-position.gb) 用于查看“未分配位置”提示。展开该行，核对当前标准、文件名和位置列表。缺少位置的文件不会自动补入其他栏。
- 同一位置可以有多个候选。加入 [MC-L0-Promoter-B.gb](../files/MC-L0-Promoter-B.gb) 与 [MC-L0-CDS-B.gb](../files/MC-L0-CDS-B.gb) 后，两个启动子和两个 CDS 对应四种组合，列表给出的长度分别为 **1,702、1,762、1,722、1,782 bp**。点击某一行时核对行内来源，避免把不同组合的结果当成同一个产物。
- 同时打开多份结果后，标签页会各自显示文档名。可以使用元件列表中的 A、B 标记和状态栏的总长度相互核对。

背景见[Golden Gate 多片段示例](golden-gate-parts.md)及[模拟克隆指南](../../guide/zh-CN/12-cloning.md)。

# Golden Gate 多片段示例

下载目标载体 [pGG-Destination.gb](../files/pGG-Destination.gb) 和四个元件文档：[GG-prom.gb](../files/GG-prom.gb)、[GG-cds.gb](../files/GG-cds.gb)、[GG-tag.gb](../files/GG-tag.gb)、[GG-term.gb](../files/GG-term.gb)。打开 **文件 → 工作台 → Golden Gate**，查看“参与 Golden Gate 组装的文档”清单。顶部文档标签的排列顺序与软件推断出的组装顺序可能不同。

## 阅读四片段预览

1. 对照来源列表里的 `pGG-Destination`、`GG-prom`、`GG-cds`、`GG-tag` 和 `GG-term`，找到代表启动子、编码区、标签和终止子的四个文档。
2. 从 **组装顺序** 的载体起始处沿接头依次阅读。展开 **已排除**，查看未纳入最终产物的片段和原因。被排除的片段并不等于整个组装失败。
3. 在 **产物预览** 核对 **3,118 bp、环状**。打开产物后用元件列表定位编码区与标签；检查酶切区域提供预期产物与对照文档的预测条带。

## 区分三种报告

| 对照文件                                                                                             | 在面板上看什么                                         |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| [GG-broken-internal-BsaI.gb](../files/GG-broken-internal-BsaI.gb)                                    | 消息指出片段内部仍有识别位点，完整的产物无法生成。     |
| [GG-broken-duplicate-overhang.gb](../files/GG-broken-duplicate-overhang.gb)                          | 多个片段共用同一突出端，系统提示顺序不唯一。           |
| [GG-warn-tag.gb](../files/GG-warn-tag.gb) 与 [GG-warn-terminator.gb](../files/GG-warn-terminator.gb) | 仍会出现 3,118 bp 的预期产物，同时提示其他可能的配对。 |

每次查看一个对照时检查来源勾选，以免同时纳入原文件和替代文件。相关页面有[单片段示例](golden-gate.md)、[模块化克隆](modular.md)和[模拟克隆指南](../../guide/zh-CN/12-cloning.md)。

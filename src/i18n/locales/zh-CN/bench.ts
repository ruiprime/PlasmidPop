import protocol from './benchProtocol';
import shelf from './benchShelf';
import methods from './benchMethods';
import assembly from './benchAssembly';
import product from './benchProduct';

export default {
  title: '克隆工作台',
  parts: '片段',
  reaction: '组装方式',
  output: '产物预览',
  intro: '从不同文档收集片段，选择组装方式，预览拼接后的产物。',
  reactions: {
    ligation: {
      label: '连接',
      heading: '片段连接',
      note: '按暂存架上的顺序',
      tip: '按末端兼容性连接收集的片段',
    },
    'golden-gate': {
      label: 'Golden Gate',
      heading: 'Golden Gate 组装',
      note: '单酶、单管反应',
      tip: '使用一种 IIS 型限制酶，在同一反应管中组装片段',
    },
    modular: {
      label: '模块化克隆',
      heading: '模块化克隆',
      note: '按标准规划组合',
      tip: '按 MoClo、YTK 等标准为各位置选择片段，预览可能的组合',
    },
    gibson: {
      label: 'Gibson',
      heading: 'Gibson 组装',
      note: '通过重叠末端拼接',
      tip: '拼接末端具有重叠序列的片段',
    },
    soe: {
      label: '重叠 PCR',
      heading: '重叠延伸 PCR',
      note: '通过重叠序列融合片段',
      tip: '预览重叠延伸 PCR（SOE）的片段拼接结果',
    },
    gateway: {
      label: 'Gateway',
      heading: 'Gateway 重组',
      note: '通过 att 位点重组',
      tip: '预览两个质粒上已标注的 att 位点之间的 BP 或 LR 重组',
    },
    yeast: {
      label: '酵母组装',
      heading: '酵母组装',
      note: '通过同源重组拼接',
      tip: '预览酵母同源重组的组装结果',
    },
  },
  shelf,
  methods,
  assembly,
  product,
  protocol,
};

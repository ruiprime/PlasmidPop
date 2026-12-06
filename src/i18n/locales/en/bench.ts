import protocol from './benchProtocol';
import shelf from './benchShelf';
import methods from './benchMethods';
import assembly from './benchAssembly';
import product from './benchProduct';

export default {
  title: 'Cloning Bench',
  parts: 'Parts',
  reaction: 'Reaction',
  output: 'What it makes',
  intro: 'Collect fragments from open documents, choose how to join them, and preview the product.',
  reactions: {
    ligation: {
      label: 'Ligation',
      heading: 'Ligation',
      note: "in the shelf's order",
      tip: 'Join fragments you have collected, by their overhangs',
    },
    'golden-gate': {
      label: 'Golden Gate',
      heading: 'Golden Gate',
      note: 'one pot, one enzyme',
      tip: 'One Type IIS enzyme, every part in one tube',
    },
    modular: {
      label: 'Modular',
      heading: 'Modular cloning',
      note: 'a standard, a plan',
      tip: 'MoClo, YTK and other standards: one part per position, every combination',
    },
    gibson: {
      label: 'Gibson',
      heading: 'Gibson',
      note: 'no restriction enzyme, matching ends',
      tip: 'Join parts with overlapping ends',
    },
    soe: {
      label: 'Overlap PCR',
      heading: 'Overlap PCR',
      note: 'fuse by PCR, tails that overlap',
      tip: 'Fuse fragments by PCR, with primers whose tails overlap the neighbour (SOE)',
    },
    gateway: {
      label: 'Gateway',
      heading: 'Gateway',
      note: 'att sites',
      tip: 'BP and LR recombination between the att sites two plasmids annotate',
    },
    yeast: {
      label: 'Yeast assembly',
      heading: 'Yeast assembly',
      note: 'in vivo, by homology',
      tip: 'Join parts in S. cerevisiae by homologous recombination (TAR, gap repair)',
    },
  },
  shelf,
  methods,
  assembly,
  product,
  protocol,
};

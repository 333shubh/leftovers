// Everything you can colour in. The renderer reads the rooms from here too, so the masks always match.
export const PARTS = {
  street: { wall: 'our walls', gable: 'the gable', trim: 'the stonework', door: 'the front door', curtain: 'the curtains', steps: 'the steps', chimney: 'the chimney', left: 'the house on the left', leftTrim: 'its stonework', right: 'the house on the right', roof: 'its roof', rightTrim: 'its stonework', garden: 'the garden wall', tree0: 'the tree on the left', tree1: 'the tree on the right' },
  living: { wall: 'the walls', panel: 'the panelling', curtain: 'the curtains', sofa: 'the sofa', chair: 'the armchair', rug: 'the rug' },
  kitchen: { wall: 'the walls', panel: 'the tiles', curtain: 'the curtains', cupboard: 'the cupboards', cooker: 'the cooker', fridge: 'the fridge' },
  hall: { wall: 'the walls', panel: 'the panelling', door: 'the front door', stairs: 'the stair carpet', rug: 'the mat', phone: 'the telephone' },
  bed: { wall: 'the walls', curtain: 'the curtains', quilt: 'the quilt', rug: 'the rug', wardrobe: 'the wardrobe', cabinet: 'the cabinet' },
  bath: { wall: 'the walls', panel: 'the tiles', curtain: 'the curtains', tub: 'the bath', door: 'the door', rug: 'the mat' },
  kids: { wall: 'the walls', panel: 'the panelling', curtain: 'the curtains', bunk: 'the bunk beds', fort: 'the blanket fort', rug: 'the rug' },
  left: { wall: 'the walls', panel: 'the panelling', curtain: 'the curtains', cloth: 'the tablecloth', cabinet: 'the sideboard', rug: 'the rug' },
  right: { wall: 'the walls', panel: 'the panelling', curtain: 'the curtains', quilt: 'the quilt', roof: 'the ceiling', rug: 'the rug' },
};
export const partsOf = k => Object.keys(PARTS[k]);

import type { CounterMaterialOption } from './catalog';

export type WorktopSurfacePattern =
  | 'veined'
  | 'marble-bold'
  | 'granite'
  | 'sparkle'
  | 'terrazzo'
  | 'concrete'
  | 'slate'
  | 'travertine'
  | 'onyx'
  | 'wood-plank'
  | 'wood-stave'
  | 'solid';

export type WorktopCollection =
  | 'Quartz & Sparkle'
  | 'Marble & Onyx'
  | 'Concrete & Slate'
  | 'Wood & Block'
  | 'Solid & Porcelain';

export type WorktopFinishSheen = 'Gloss' | 'Matt' | 'Satin' | 'Natural Timber';

export interface WorktopVisualSpec {
  surfacePattern: WorktopSurfacePattern;
  collection: WorktopCollection;
  sheenLabel: WorktopFinishSheen;
  metalness: number;
}

interface WorktopSeedInput {
  id: string;
  name: string;
  shortName: string;
  slabThickness: string;
  stonePattern: 'veined' | 'granite';
  surfacePattern: WorktopSurfacePattern;
  collection: WorktopCollection;
  sheenLabel: WorktopFinishSheen;
  pricePerMeterKES: number;
  swatchHex: string;
  veinHex: string;
  roughness: number;
  clearcoat: number;
  metalness?: number;
  description: string;
}

const WORKTOP_SEEDS: WorktopSeedInput[] = [
  // =========================================================================
  // EXISTING CORE SHOWROOM WORKTOPS (SORT 1–3 PRESERVED)
  // =========================================================================
  {
    id: 'white-quartz',
    name: 'White Quartz Countertop',
    shortName: 'White Quartz',
    slabThickness: '20mm Mitred to 40mm Edge',
    stonePattern: 'veined',
    surfacePattern: 'veined',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 24000,
    swatchHex: '#F2F3F5',
    veinHex: '#C5C9D1',
    roughness: 0.12,
    clearcoat: 0.95,
    description:
      'Non-porous Calacatta engineered quartz slab with subtle dove-grey veining.',
  },
  {
    id: 'nairobi-granite',
    name: 'Nairobi Black Granite',
    shortName: 'Black Granite',
    slabThickness: '20mm Bullnose Polished',
    stonePattern: 'granite',
    surfacePattern: 'granite',
    collection: 'Concrete & Slate',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 18500,
    swatchHex: '#1F2226',
    veinHex: '#4C525C',
    roughness: 0.16,
    clearcoat: 0.85,
    description:
      'Heat-proof absolute black natural granite with fine crystalline mineral flecks.',
  },
  {
    id: 'carrara-marble',
    name: 'Warm Travertine Quartz',
    shortName: 'Warm Quartz',
    slabThickness: '20mm Chamfered Edge',
    stonePattern: 'veined',
    surfacePattern: 'veined',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 26500,
    swatchHex: '#EAE4DC',
    veinHex: '#B8ACA0',
    roughness: 0.14,
    clearcoat: 0.9,
    description:
      'Cream limestone-toned quartz engineered for stain immunity against turmeric & coffee.',
  },

  // =========================================================================
  // PORCELAIN & ULTRA-THIN CERAMIC SLABS (X-STONE)
  // =========================================================================
  {
    id: 'marmo-bianco',
    name: 'Marmo Bianco',
    shortName: 'Marmo Bianco',
    slabThickness: '12mm Sintered Porcelain',
    stonePattern: 'veined',
    surfacePattern: 'veined',
    collection: 'Solid & Porcelain',
    sheenLabel: 'Satin',
    pricePerMeterKES: 29500,
    swatchHex: '#F8F8F7',
    veinHex: '#BFC3C8',
    roughness: 0.36,
    clearcoat: 0.3,
    description:
      'Crisp bright white sintered porcelain worktop with delicate ash-grey diagonal marble veining.',
  },
  {
    id: 'marmo-noir',
    name: 'Marmo Noir',
    shortName: 'Marmo Noir',
    slabThickness: '12mm Sintered Porcelain',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Solid & Porcelain',
    sheenLabel: 'Satin',
    pricePerMeterKES: 31000,
    swatchHex: '#131416',
    veinHex: '#C8B598',
    roughness: 0.34,
    clearcoat: 0.32,
    description:
      'Jet-black ultra-compact porcelain slab crossed by crisp intersecting white and warm gold hairlines.',
  },
  {
    id: 'oxidized-slate',
    name: 'Oxidized Slate',
    shortName: 'Oxidized Slate',
    slabThickness: '12mm Sintered Porcelain',
    stonePattern: 'granite',
    surfacePattern: 'slate',
    collection: 'Concrete & Slate',
    sheenLabel: 'Matt',
    pricePerMeterKES: 29000,
    swatchHex: '#8A776C',
    veinHex: '#67584E',
    roughness: 0.62,
    clearcoat: 0.12,
    metalness: 0.14,
    description:
      'Weathered taupe-bronze slate porcelain blending warm umber patina with natural slate clouding.',
  },
  {
    id: 'travertine',
    name: 'Travertine',
    shortName: 'Travertine',
    slabThickness: '12mm Sintered Porcelain',
    stonePattern: 'veined',
    surfacePattern: 'travertine',
    collection: 'Solid & Porcelain',
    sheenLabel: 'Matt',
    pricePerMeterKES: 28500,
    swatchHex: '#BDB0A0',
    veinHex: '#9F8F7D',
    roughness: 0.56,
    clearcoat: 0.15,
    description:
      'Warm sand-taupe Roman travertine porcelain displaying linear sedimentary strata.',
  },
  {
    id: 'tundra-grey',
    name: 'Tundra Grey',
    shortName: 'Tundra Grey',
    slabThickness: '12mm Sintered Porcelain',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Solid & Porcelain',
    sheenLabel: 'Satin',
    pricePerMeterKES: 29000,
    swatchHex: '#DCDADF',
    veinHex: '#B9B5BE',
    roughness: 0.44,
    clearcoat: 0.22,
    description:
      'Soft cool ice-grey marble-look porcelain with misty clouding and delicate white veins.',
  },

  // =========================================================================
  // CLASSIC & MODERN LAMINATES
  // =========================================================================
  {
    id: 'beech',
    name: 'Beech',
    shortName: 'Beech',
    slabThickness: '38mm Postform Laminate',
    stonePattern: 'granite',
    surfacePattern: 'wood-stave',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 12500,
    swatchHex: '#D6AA7A',
    veinHex: '#AE7E4E',
    roughness: 0.48,
    clearcoat: 0.2,
    description:
      'Warm honey-blonde European beechwood timber worktop with fine straight linear grain.',
  },
  {
    id: 'black-stone',
    name: 'Black Stone',
    shortName: 'Black Stone',
    slabThickness: '38mm Square-Edge Laminate',
    stonePattern: 'granite',
    surfacePattern: 'granite',
    collection: 'Concrete & Slate',
    sheenLabel: 'Matt',
    pricePerMeterKES: 13500,
    swatchHex: '#2F3134',
    veinHex: '#5A5D62',
    roughness: 0.58,
    clearcoat: 0.15,
    description:
      'Textured charcoal-black granite stone laminate with fine peppered mineral flecks.',
  },
  {
    id: 'constellation',
    name: 'Constellation',
    shortName: 'Constellation',
    slabThickness: '38mm Postform Gloss',
    stonePattern: 'granite',
    surfacePattern: 'sparkle',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 15500,
    swatchHex: '#1B1D21',
    veinHex: '#AEB8C4',
    roughness: 0.11,
    clearcoat: 0.94,
    metalness: 0.08,
    description:
      'Deep jet-black high-gloss surface dusted with pinpoint silver sparkle flecks.',
  },
  {
    id: 'hailstone',
    name: 'Hailstone',
    shortName: 'Hailstone',
    slabThickness: '38mm Square-Edge Laminate',
    stonePattern: 'granite',
    surfacePattern: 'granite',
    collection: 'Concrete & Slate',
    sheenLabel: 'Matt',
    pricePerMeterKES: 12500,
    swatchHex: '#E4DCCF',
    veinHex: '#C7BEAE',
    roughness: 0.52,
    clearcoat: 0.18,
    description:
      'Warm pale-cream hailstone granite effect finely speckled with soft sandstone mineral grain.',
  },
  {
    id: 'light-oak-effect',
    name: 'Light Oak Effect',
    shortName: 'Light Oak Effect',
    slabThickness: '38mm Postform Laminate',
    stonePattern: 'veined',
    surfacePattern: 'wood-plank',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 13000,
    swatchHex: '#C19A6B',
    veinHex: '#926C41',
    roughness: 0.55,
    clearcoat: 0.14,
    description:
      'Warm golden-honey planked oak laminate with natural cathedral wood grain.',
  },
  {
    id: 'stone',
    name: 'Stone',
    shortName: 'Stone',
    slabThickness: '38mm Square-Edge Laminate',
    stonePattern: 'granite',
    surfacePattern: 'granite',
    collection: 'Concrete & Slate',
    sheenLabel: 'Matt',
    pricePerMeterKES: 12500,
    swatchHex: '#A99FA1',
    veinHex: '#6A6163',
    roughness: 0.58,
    clearcoat: 0.14,
    description:
      'Coarse multi-tone taupe-grey granite effect speckled with chunky pebble mineral chips.',
  },
  {
    id: 'vermont',
    name: 'Vermont',
    shortName: 'Vermont',
    slabThickness: '38mm Postform Laminate',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Solid & Porcelain',
    sheenLabel: 'Satin',
    pricePerMeterKES: 13000,
    swatchHex: '#E5E5E2',
    veinHex: '#9B9996',
    roughness: 0.4,
    clearcoat: 0.35,
    description:
      'Bright white breccia marble laminate patterned with soft dove-grey stone clouding.',
  },
  {
    id: 'walnut-effect',
    name: 'Walnut Effect',
    shortName: 'Walnut Effect',
    slabThickness: '38mm Postform Laminate',
    stonePattern: 'veined',
    surfacePattern: 'wood-stave',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 13500,
    swatchHex: '#A87D52',
    veinHex: '#6B4828',
    roughness: 0.5,
    clearcoat: 0.18,
    description:
      'Warm chestnut-brown stave walnut wood laminate blending golden heartwood and amber tones.',
  },
  {
    id: 'white',
    name: 'White',
    shortName: 'White',
    slabThickness: '38mm Square-Edge Laminate',
    stonePattern: 'veined',
    surfacePattern: 'solid',
    collection: 'Solid & Porcelain',
    sheenLabel: 'Satin',
    pricePerMeterKES: 12000,
    swatchHex: '#FAFAFA',
    veinHex: '#EBEBEB',
    roughness: 0.42,
    clearcoat: 0.25,
    description:
      'Crisp optical pure alpine white satin worktop for clean architectural joinery.',
  },

  // =========================================================================
  // LUXURY & COMPACT LAMINATES / SOLID SURFACES
  // =========================================================================
  {
    id: 'arden-black',
    name: 'Arden Black',
    shortName: 'Arden Black',
    slabThickness: '22mm Square-Edge',
    stonePattern: 'granite',
    surfacePattern: 'solid',
    collection: 'Concrete & Slate',
    sheenLabel: 'Matt',
    pricePerMeterKES: 16500,
    swatchHex: '#101011',
    veinHex: '#262628',
    roughness: 0.6,
    clearcoat: 0.12,
    description:
      'Deep solid matte obsidian-black Arden worktop with smooth architectural sheen.',
  },
  {
    id: 'arden-white',
    name: 'Arden White',
    shortName: 'Arden White',
    slabThickness: '22mm Square-Edge',
    stonePattern: 'granite',
    surfacePattern: 'solid',
    collection: 'Solid & Porcelain',
    sheenLabel: 'Matt',
    pricePerMeterKES: 16500,
    swatchHex: '#DFD6C8',
    veinHex: '#C8BEB0',
    roughness: 0.54,
    clearcoat: 0.16,
    description:
      'Warm parchment-cream matte Arden stone surface with soft muted sand undertones.',
  },
  {
    id: 'black',
    name: 'Black',
    shortName: 'Black',
    slabThickness: '22mm Compact Matte',
    stonePattern: 'granite',
    surfacePattern: 'solid',
    collection: 'Solid & Porcelain',
    sheenLabel: 'Matt',
    pricePerMeterKES: 16000,
    swatchHex: '#111113',
    veinHex: '#242528',
    roughness: 0.68,
    clearcoat: 0.08,
    description:
      'Anti-fingerprint ultra-matte jet black slimline square-edge countertop.',
  },
  {
    id: 'calacatta-cloud-gloss',
    name: 'Calacatta Cloud Gloss',
    shortName: 'Calacatta Cloud Gloss',
    slabThickness: '38mm High-Gloss Square',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 18500,
    swatchHex: '#E4E4E4',
    veinHex: '#9D9E9F',
    roughness: 0.08,
    clearcoat: 0.98,
    description:
      'High-gloss pale cool marble slab featuring rich smoked-grey drifting clouds.',
  },
  {
    id: 'calacatta-cloud-matt',
    name: 'Calacatta Cloud Matt',
    shortName: 'Calacatta Cloud Matt',
    slabThickness: '22mm Square-Edge Matt',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Marble & Onyx',
    sheenLabel: 'Matt',
    pricePerMeterKES: 17500,
    swatchHex: '#E3E3E3',
    veinHex: '#9FA0A1',
    roughness: 0.58,
    clearcoat: 0.14,
    description:
      'Velvet-matt honed pale marble finish featuring moody charcoal-grey cloud veining.',
  },
  {
    id: 'calacatta-gold',
    name: 'Calacatta Gold',
    shortName: 'Calacatta Gold',
    slabThickness: '25mm Square-Edge Solid',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 27500,
    swatchHex: '#EEEAE0',
    veinHex: '#CDB696',
    roughness: 0.14,
    clearcoat: 0.88,
    description:
      'Creamy luxury alabaster marble swept with soft warm gold and taupe diagonal veins.',
  },
  {
    id: 'carrara-bianco-gloss',
    name: 'Carrara Bianco Gloss',
    shortName: 'Carrara Gloss',
    slabThickness: '38mm High-Gloss Square',
    stonePattern: 'veined',
    surfacePattern: 'veined',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 18500,
    swatchHex: '#F4F4F4',
    veinHex: '#D4D5D7',
    roughness: 0.08,
    clearcoat: 0.98,
    description:
      'Mirror-polished silky white Carrara marble with subtle wispy pale-silver veining.',
  },
  {
    id: 'carrara-bianco-matt',
    name: 'Carrara Bianco Matt',
    shortName: 'Carrara Matt',
    slabThickness: '22mm Square-Edge Matt',
    stonePattern: 'veined',
    surfacePattern: 'veined',
    collection: 'Marble & Onyx',
    sheenLabel: 'Matt',
    pricePerMeterKES: 17500,
    swatchHex: '#F3F3F3',
    veinHex: '#D4D5D7',
    roughness: 0.58,
    clearcoat: 0.14,
    description:
      'Honed matte white Carrara finish traced with whisper-soft cool dove-grey wisps.',
  },
  {
    id: 'crystal-black',
    name: 'Crystal Black',
    shortName: 'Crystal Black',
    slabThickness: '25mm Solid Surface',
    stonePattern: 'granite',
    surfacePattern: 'sparkle',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 23500,
    swatchHex: '#1F1F21',
    veinHex: '#A2A8B0',
    roughness: 0.12,
    clearcoat: 0.92,
    metalness: 0.08,
    description:
      'Obsidian black stone speckled with crisp silver crushed-crystal flecks.',
  },
  {
    id: 'crystal-grey',
    name: 'Crystal Grey',
    shortName: 'Crystal Grey',
    slabThickness: '25mm Solid Surface',
    stonePattern: 'granite',
    surfacePattern: 'sparkle',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 23000,
    swatchHex: '#807E7C',
    veinHex: '#565554',
    roughness: 0.14,
    clearcoat: 0.9,
    metalness: 0.06,
    description:
      'Architectural medium slate-grey stone dotted with fine charcoal and silver specks.',
  },
  {
    id: 'crystal-white',
    name: 'Crystal White',
    shortName: 'Crystal White',
    slabThickness: '25mm Solid Surface',
    stonePattern: 'granite',
    surfacePattern: 'sparkle',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 23000,
    swatchHex: '#E6E6E8',
    veinHex: '#9A9BA0',
    roughness: 0.12,
    clearcoat: 0.94,
    description:
      'Cool glacier-white stone speckled with contrasting fine grey and silver crystal grains.',
  },
  {
    id: 'dark-onyx',
    name: 'Dark Onyx',
    shortName: 'Dark Onyx',
    slabThickness: '22mm Gloss Marble',
    stonePattern: 'granite',
    surfacePattern: 'slate',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 19500,
    swatchHex: '#686865',
    veinHex: '#8A8A86',
    roughness: 0.1,
    clearcoat: 0.96,
    description:
      'Smoky mid-dark charcoal stone with cloudy ash-grey mineral movement.',
  },
  {
    id: 'grey-oak',
    name: 'Grey Oak',
    shortName: 'Grey Oak',
    slabThickness: '38mm Textured Timber',
    stonePattern: 'veined',
    surfacePattern: 'wood-plank',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 15000,
    swatchHex: '#7C7369',
    veinHex: '#544C44',
    roughness: 0.58,
    clearcoat: 0.12,
    description:
      'Weathered drift grey-taupe oak timber with fine linear dark wood pores.',
  },
  {
    id: 'highland-oak',
    name: 'Highland Oak',
    shortName: 'Highland Oak',
    slabThickness: '38mm Textured Timber',
    stonePattern: 'veined',
    surfacePattern: 'wood-plank',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 15000,
    swatchHex: '#C3A27F',
    veinHex: '#846342',
    roughness: 0.56,
    clearcoat: 0.14,
    description:
      'Warm honey-tan Highland oak patterned with dark rustic knots and tactile timber grain.',
  },
  {
    id: 'industrial-concrete',
    name: 'Industrial Concrete',
    shortName: 'Industrial Concrete',
    slabThickness: '38mm Textured Concrete',
    stonePattern: 'granite',
    surfacePattern: 'concrete',
    collection: 'Concrete & Slate',
    sheenLabel: 'Matt',
    pricePerMeterKES: 15500,
    swatchHex: '#938B82',
    veinHex: '#6D665E',
    roughness: 0.66,
    clearcoat: 0.1,
    description:
      'Urban warm taupe troweled concrete worktop with natural aggregate speckling.',
  },
  {
    id: 'italian-concrete',
    name: 'Italian Concrete',
    shortName: 'Italian Concrete',
    slabThickness: '22mm Slim Square Concrete',
    stonePattern: 'granite',
    surfacePattern: 'concrete',
    collection: 'Concrete & Slate',
    sheenLabel: 'Matt',
    pricePerMeterKES: 16500,
    swatchHex: '#615A55',
    veinHex: '#443E3A',
    roughness: 0.58,
    clearcoat: 0.14,
    description:
      'Deep umber-charcoal Milanese concrete surface with rich troweled tonal depth.',
  },
  {
    id: 'light-oak-block',
    name: 'Light Oak Block',
    shortName: 'Light Oak Block',
    slabThickness: '38mm Butcher Block',
    stonePattern: 'granite',
    surfacePattern: 'wood-stave',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 15000,
    swatchHex: '#B69065',
    veinHex: '#8B6740',
    roughness: 0.5,
    clearcoat: 0.18,
    description:
      'Classic warm golden-tan oak butcher-block worktop arranged in clean vertical staves.',
  },
  {
    id: 'light-onyx',
    name: 'Light Onyx',
    shortName: 'Light Onyx',
    slabThickness: '22mm Gloss Marble',
    stonePattern: 'veined',
    surfacePattern: 'onyx',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 19500,
    swatchHex: '#C2B9AD',
    veinHex: '#B39E7D',
    roughness: 0.11,
    clearcoat: 0.94,
    description:
      'Warm pale putty onyx crossed by fine golden-ochre geometric crackle veins.',
  },
  {
    id: 'light-walnut-block',
    name: 'Light Walnut Block',
    shortName: 'Light Walnut Block',
    slabThickness: '38mm Butcher Block',
    stonePattern: 'granite',
    surfacePattern: 'wood-stave',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 15500,
    swatchHex: '#A37349',
    veinHex: '#6E492B',
    roughness: 0.48,
    clearcoat: 0.2,
    description:
      'Warm honey-chestnut walnut butcher-block staves blending golden sapwood and darker strips.',
  },
  {
    id: 'limed-oak',
    name: 'Limed Oak',
    shortName: 'Limed Oak',
    slabThickness: '38mm Textured Timber',
    stonePattern: 'veined',
    surfacePattern: 'wood-plank',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 15000,
    swatchHex: '#ADA69E',
    veinHex: '#8D857B',
    roughness: 0.58,
    clearcoat: 0.12,
    description:
      'Chalk-washed cool oat-grey vertical oak timber with subtle silver-beige grain.',
  },
  {
    id: 'luna-marble',
    name: 'Luna Marble',
    shortName: 'Luna Marble',
    slabThickness: '22mm Slim Square Marble',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Marble & Onyx',
    sheenLabel: 'Satin',
    pricePerMeterKES: 17500,
    swatchHex: '#D1D1D2',
    veinHex: '#A5A6AA',
    roughness: 0.34,
    clearcoat: 0.42,
    description:
      'Icy dove-grey moonstone marble finish streaked with cloudy pewter and chalk swirls.',
  },
  {
    id: 'midnight-pearl',
    name: 'Midnight Pearl',
    shortName: 'Midnight Pearl',
    slabThickness: '22mm Gloss Mineral',
    stonePattern: 'granite',
    surfacePattern: 'granite',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 18500,
    swatchHex: '#282B2D',
    veinHex: '#99A2AC',
    roughness: 0.14,
    clearcoat: 0.88,
    metalness: 0.08,
    description:
      'Deep charcoal obsidian stone speckled heavily with silver-pearl mineral flecks.',
  },
  {
    id: 'mid-onyx',
    name: 'Mid Onyx',
    shortName: 'Mid Onyx',
    slabThickness: '22mm Gloss Marble',
    stonePattern: 'veined',
    surfacePattern: 'onyx',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 19500,
    swatchHex: '#7B766B',
    veinHex: '#8C7D64',
    roughness: 0.12,
    clearcoat: 0.92,
    description:
      'Medium taupe-slate onyx laced with thin golden-umber crackle veins.',
  },
  {
    id: 'nero-luna',
    name: 'Nero Luna',
    shortName: 'Nero Luna',
    slabThickness: '22mm Slim Square Marble',
    stonePattern: 'granite',
    surfacePattern: 'concrete',
    collection: 'Concrete & Slate',
    sheenLabel: 'Matt',
    pricePerMeterKES: 18000,
    swatchHex: '#4D4D4F',
    veinHex: '#666669',
    roughness: 0.48,
    clearcoat: 0.22,
    description:
      'Dark matte slate-charcoal stone surface with soft muted graphite micro-movement.',
  },
  {
    id: 'nero-marble',
    name: 'Nero Marble',
    shortName: 'Nero Marble',
    slabThickness: '22mm Gloss Marble',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 19000,
    swatchHex: '#222120',
    veinHex: '#6E6C6A',
    roughness: 0.12,
    clearcoat: 0.92,
    description:
      'High-gloss jet black marble with dramatic billowing grey and silver clouding.',
  },
  {
    id: 'nero-marquina',
    name: 'Nero Marquina',
    shortName: 'Nero Marquina',
    slabThickness: '22mm Slim Square Marble',
    stonePattern: 'veined',
    surfacePattern: 'veined',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 21500,
    swatchHex: '#3E3E40',
    veinHex: '#A4A5A8',
    roughness: 0.11,
    clearcoat: 0.94,
    description:
      'Deep charcoal-black Marquina marble interlaced with fine bright ash-white veining.',
  },
  {
    id: 'oak-lodge',
    name: 'Oak Lodge',
    shortName: 'Oak Lodge',
    slabThickness: '38mm Textured Timber',
    stonePattern: 'veined',
    surfacePattern: 'wood-plank',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 15500,
    swatchHex: '#A78D72',
    veinHex: '#7D644B',
    roughness: 0.6,
    clearcoat: 0.12,
    description:
      'Washed natural lodge oak featuring straight blonde-taupe grain lines.',
  },
  {
    id: 'oxidized-bronze',
    name: 'Oxidized Bronze',
    shortName: 'Oxidized Bronze',
    slabThickness: '12.5mm Compact Metallic',
    stonePattern: 'granite',
    surfacePattern: 'slate',
    collection: 'Concrete & Slate',
    sheenLabel: 'Satin',
    pricePerMeterKES: 22500,
    swatchHex: '#3D3A2E',
    veinHex: '#574C38',
    roughness: 0.44,
    clearcoat: 0.28,
    metalness: 0.28,
    description:
      'Dark smoked olive-bronze metallic surface aged with warm muted copper undertones.',
  },
  {
    id: 'purbeck',
    name: 'Purbeck',
    shortName: 'Purbeck',
    slabThickness: '38mm Square-Edge Matt',
    stonePattern: 'granite',
    surfacePattern: 'slate',
    collection: 'Concrete & Slate',
    sheenLabel: 'Matt',
    pricePerMeterKES: 15500,
    swatchHex: '#827B75',
    veinHex: '#B2A89C',
    roughness: 0.56,
    clearcoat: 0.14,
    description:
      'Expressive dark layered shale and Dorset slate stone with warm mineral strata.',
  },
  {
    id: 'sabbia-marble',
    name: 'Sabbia Marble',
    shortName: 'Sabbia Marble',
    slabThickness: '22mm Slim Square Marble',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Marble & Onyx',
    sheenLabel: 'Satin',
    pricePerMeterKES: 18500,
    swatchHex: '#CEC1B2',
    veinHex: '#B69074',
    roughness: 0.48,
    clearcoat: 0.22,
    description:
      'Warm sandy peach-cream marble veined with terracotta-rust and camel mineral streaks.',
  },
  {
    id: 'saddle-oak',
    name: 'Saddle Oak',
    shortName: 'Saddle Oak',
    slabThickness: '38mm Textured Timber',
    stonePattern: 'veined',
    surfacePattern: 'wood-plank',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 15500,
    swatchHex: '#634C2C',
    veinHex: '#85653B',
    roughness: 0.54,
    clearcoat: 0.16,
    description:
      'Deep rich smoked-caramel saddle oak timber with vertical straight pore grain.',
  },
  {
    id: 'santorini-oak',
    name: 'Santorini Oak',
    shortName: 'Santorini Oak',
    slabThickness: '38mm Textured Timber',
    stonePattern: 'veined',
    surfacePattern: 'solid',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 15500,
    swatchHex: '#E6E3DF',
    veinHex: '#D5D1CB',
    roughness: 0.58,
    clearcoat: 0.12,
    description:
      'Ultra-pale chalk-bleached Aegean coastal oak in smooth matte warm ivory.',
  },
  {
    id: 'serpentine-marble',
    name: 'Serpentine Marble',
    shortName: 'Serpentine Marble',
    slabThickness: '22mm Slim Square Marble',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Marble & Onyx',
    sheenLabel: 'Satin',
    pricePerMeterKES: 20500,
    swatchHex: '#666E5E',
    veinHex: '#B59D84',
    roughness: 0.22,
    clearcoat: 0.72,
    description:
      'Botanical sage-forest green marble laced with warm amber-copper and pale mist veins.',
  },
  {
    id: 'swiss-oak',
    name: 'Swiss Oak',
    shortName: 'Swiss Oak',
    slabThickness: '38mm Textured Timber',
    stonePattern: 'veined',
    surfacePattern: 'wood-plank',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 15500,
    swatchHex: '#473321',
    veinHex: '#2D1F13',
    roughness: 0.56,
    clearcoat: 0.14,
    description:
      'Deep espresso dark smoked Swiss oak planked timber with bold vertical grain.',
  },
  {
    id: 'terrazzo-white',
    name: 'Terrazzo White',
    shortName: 'Terrazzo White',
    slabThickness: '12.5mm Compact Stone',
    stonePattern: 'granite',
    surfacePattern: 'terrazzo',
    collection: 'Concrete & Slate',
    sheenLabel: 'Matt',
    pricePerMeterKES: 21500,
    swatchHex: '#DAD6D1',
    veinHex: '#7E7B76',
    roughness: 0.52,
    clearcoat: 0.18,
    description:
      'Off-white matte stone speckled with fine charcoal, dove, and warm stone chips.',
  },
  {
    id: 'travertine-classic',
    name: 'Travertine Classic',
    shortName: 'Travertine Classic',
    slabThickness: '22mm Slim Square Stone',
    stonePattern: 'veined',
    surfacePattern: 'travertine',
    collection: 'Marble & Onyx',
    sheenLabel: 'Matt',
    pricePerMeterKES: 18500,
    swatchHex: '#E3D9D1',
    veinHex: '#CABBB0',
    roughness: 0.54,
    clearcoat: 0.16,
    description:
      'Pale creamy ivory vein-cut travertine with tranquil linear limestone striations.',
  },
  {
    id: 'travertine-moka',
    name: 'Travertine Moka',
    shortName: 'Travertine Moka',
    slabThickness: '22mm Slim Square Stone',
    stonePattern: 'veined',
    surfacePattern: 'travertine',
    collection: 'Marble & Onyx',
    sheenLabel: 'Matt',
    pricePerMeterKES: 19000,
    swatchHex: '#91867C',
    veinHex: '#70665D',
    roughness: 0.54,
    clearcoat: 0.16,
    description:
      'Warm cocoa-taupe travertine layered with subtle darker mocha sedimentary stripes.',
  },
  {
    id: 'washed-concrete',
    name: 'Washed Concrete',
    shortName: 'Washed Concrete',
    slabThickness: '22mm Textured Concrete',
    stonePattern: 'granite',
    surfacePattern: 'concrete',
    collection: 'Concrete & Slate',
    sheenLabel: 'Matt',
    pricePerMeterKES: 16500,
    swatchHex: '#8A8886',
    veinHex: '#A6A4A2',
    roughness: 0.64,
    clearcoat: 0.1,
    description:
      'Cool mid-grey troweled architectural concrete with soft mottled lime-cloud texture.',
  },

  // =========================================================================
  // ENGINEERED QUARTZ SLABS (XENA / GEMINI)
  // =========================================================================
  {
    id: 'arctic-starburst',
    name: 'Arctic Starburst',
    shortName: 'Arctic Starburst',
    slabThickness: '20mm / 30mm Quartz',
    stonePattern: 'granite',
    surfacePattern: 'sparkle',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 24500,
    swatchHex: '#DDD9D4',
    veinHex: '#969490',
    roughness: 0.08,
    clearcoat: 0.98,
    metalness: 0.06,
    description:
      'Warm off-white engineered quartz scattered with subtle silver-grey crystalline specks.',
  },
  {
    id: 'aspen-ice',
    name: 'Aspen Ice',
    shortName: 'Aspen Ice',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'veined',
    surfacePattern: 'solid',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 24000,
    swatchHex: '#E3DFD8',
    veinHex: '#D2CEC6',
    roughness: 0.1,
    clearcoat: 0.95,
    description:
      'Uniform pale bone-white quartz offering a calm warm-stone architectural backdrop.',
  },
  {
    id: 'atlas-white',
    name: 'Atlas White',
    shortName: 'Atlas White',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'granite',
    surfacePattern: 'granite',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 26500,
    swatchHex: '#C0BCB4',
    veinHex: '#7E7B75',
    roughness: 0.11,
    clearcoat: 0.94,
    description:
      'Richly mottled pale-stone breccia quartz patterned with chunky mid-grey mineral clusters.',
  },
  {
    id: 'bellagio',
    name: 'Bellagio',
    shortName: 'Bellagio',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 27000,
    swatchHex: '#EFE9E3',
    veinHex: '#8B8987',
    roughness: 0.1,
    clearcoat: 0.95,
    description:
      'Warm ivory pearl quartz defined by a clean bold diagonal smoky-grey marble river.',
  },
  {
    id: 'calacatta-goldlight',
    name: 'Calacatta Goldlight',
    shortName: 'Calacatta Goldlight',
    slabThickness: '20mm / 30mm Quartz',
    stonePattern: 'veined',
    surfacePattern: 'veined',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 29500,
    swatchHex: '#F0EFEF',
    veinHex: '#CBB99B',
    roughness: 0.1,
    clearcoat: 0.96,
    description:
      'Luminous soft white Calacatta quartz graced with fine champagne-gold diagonal veins.',
  },
  {
    id: 'capri',
    name: 'Capri',
    shortName: 'Capri',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'veined',
    surfacePattern: 'veined',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 25500,
    swatchHex: '#DBD9D5',
    veinHex: '#B8B6B2',
    roughness: 0.12,
    clearcoat: 0.92,
    description:
      'Pale dove-white engineered quartz traced with whisper-soft ash mineral wisps.',
  },
  {
    id: 'cement-lux',
    name: 'Cement Lux',
    shortName: 'Cement Lux',
    slabThickness: '20mm Honed Quartz',
    stonePattern: 'granite',
    surfacePattern: 'concrete',
    collection: 'Concrete & Slate',
    sheenLabel: 'Satin',
    pricePerMeterKES: 26000,
    swatchHex: '#C1BBB0',
    veinHex: '#9D978C',
    roughness: 0.42,
    clearcoat: 0.25,
    description:
      'Warm greige cement-look quartz offering stain-proof durability with soft honed patina.',
  },
  {
    id: 'cement-noir',
    name: 'Cement Noir',
    shortName: 'Cement Noir',
    slabThickness: '20mm Honed Quartz',
    stonePattern: 'granite',
    surfacePattern: 'concrete',
    collection: 'Concrete & Slate',
    sheenLabel: 'Satin',
    pricePerMeterKES: 26500,
    swatchHex: '#5B5B55',
    veinHex: '#42423D',
    roughness: 0.44,
    clearcoat: 0.22,
    description:
      'Dark charcoal-olive industrial concrete quartz with deep matte graphite shading.',
  },
  {
    id: 'enzo',
    name: 'Enzo',
    shortName: 'Enzo',
    slabThickness: '20mm / 30mm Quartz',
    stonePattern: 'veined',
    surfacePattern: 'veined',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 29000,
    swatchHex: '#CFD0D1',
    veinHex: '#ACAEB0',
    roughness: 0.1,
    clearcoat: 0.96,
    description:
      'Cool mist-grey white quartz with gentle sweeping silver-grey marble veining.',
  },
  {
    id: 'falcon-ice',
    name: 'Falcon Ice',
    shortName: 'Falcon Ice',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'granite',
    surfacePattern: 'solid',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 24500,
    swatchHex: '#A6A39E',
    veinHex: '#8E8A85',
    roughness: 0.1,
    clearcoat: 0.95,
    metalness: 0.06,
    description:
      'Smooth neutral warm-taupe grey quartz with clean architectural uniformity.',
  },
  {
    id: 'graphite-ice',
    name: 'Graphite Ice',
    shortName: 'Graphite Ice',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'granite',
    surfacePattern: 'solid',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 25000,
    swatchHex: '#403E37',
    veinHex: '#2E2C27',
    roughness: 0.1,
    clearcoat: 0.95,
    metalness: 0.08,
    description:
      'Deep warm charcoal-graphite quartz for sleek monochrome minimalist worktops.',
  },
  {
    id: 'highland-white',
    name: 'Highland White',
    shortName: 'Highland White',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'granite',
    surfacePattern: 'granite',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 24000,
    swatchHex: '#AEA99F',
    veinHex: '#615F59',
    roughness: 0.12,
    clearcoat: 0.92,
    description:
      'Coarse warm cream-and-sandstone granite quartz densely speckled with slate minerals.',
  },
  {
    id: 'iron-starburst',
    name: 'Iron Starburst',
    shortName: 'Iron Starburst',
    slabThickness: '20mm / 30mm Quartz',
    stonePattern: 'granite',
    surfacePattern: 'sparkle',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 25500,
    swatchHex: '#72716F',
    veinHex: '#484746',
    roughness: 0.09,
    clearcoat: 0.96,
    metalness: 0.1,
    description:
      'Neutral mid iron-grey engineered quartz dotted with pinpoint dark and metallic crystal flecks.',
  },
  {
    id: 'midnight-starburst',
    name: 'Midnight Starburst',
    shortName: 'Midnight Starburst',
    slabThickness: '20mm / 30mm Quartz',
    stonePattern: 'granite',
    surfacePattern: 'sparkle',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 25500,
    swatchHex: '#1A1A1A',
    veinHex: '#5C5D60',
    roughness: 0.08,
    clearcoat: 0.98,
    metalness: 0.1,
    description:
      'Jet-black engineered quartz studded with subtle silver-grey mineral starburst specks.',
  },
  {
    id: 'scorpio-blue',
    name: 'Scorpio Blue',
    shortName: 'Scorpio Blue',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 27500,
    swatchHex: '#BCC6D2',
    veinHex: '#3B52A0',
    roughness: 0.1,
    clearcoat: 0.95,
    metalness: 0.08,
    description:
      'Pale icy blue-white marble quartz dramatically veined with vivid sapphire-cobalt rivers.',
  },
  {
    id: 'scorpio-green',
    name: 'Scorpio Green',
    shortName: 'Scorpio Green',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 27500,
    swatchHex: '#C7CECA',
    veinHex: '#2B4D3E',
    roughness: 0.1,
    clearcoat: 0.95,
    metalness: 0.08,
    description:
      'Frosted cool pale-sage marble quartz streaked with deep forest-emerald mineral veins.',
  },
  {
    id: 'statuario',
    name: 'Statuario',
    shortName: 'Statuario',
    slabThickness: '20mm / 30mm Quartz',
    stonePattern: 'veined',
    surfacePattern: 'veined',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 29500,
    swatchHex: '#E1DFD8',
    veinHex: '#C2C0B9',
    roughness: 0.09,
    clearcoat: 0.96,
    description:
      'Soft warm off-white Statuario quartz defined by whisper-thin pale diagonal veining.',
  },
  {
    id: 'taurus',
    name: 'Taurus',
    shortName: 'Taurus',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'veined',
    surfacePattern: 'veined',
    collection: 'Concrete & Slate',
    sheenLabel: 'Satin',
    pricePerMeterKES: 25500,
    swatchHex: '#3B3938',
    veinHex: '#5A5857',
    roughness: 0.22,
    clearcoat: 0.72,
    description:
      'Deep smoky charcoal-brown quartz with subtle pale hairline mineral movement.',
  },
  {
    id: 'timberwolf',
    name: 'Timberwolf',
    shortName: 'Timberwolf',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'granite',
    surfacePattern: 'concrete',
    collection: 'Concrete & Slate',
    sheenLabel: 'Satin',
    pricePerMeterKES: 25500,
    swatchHex: '#B6AE9F',
    veinHex: '#8E8576',
    roughness: 0.28,
    clearcoat: 0.52,
    description:
      'Warm taupe-greige mottled quartz blending soft sand clouds with natural stone depth.',
  },
  {
    id: 'titan',
    name: 'Titan',
    shortName: 'Titan',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Concrete & Slate',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 26000,
    swatchHex: '#272321',
    veinHex: '#968E83',
    roughness: 0.14,
    clearcoat: 0.88,
    description:
      'Deep espresso-black stone interlaced with sharp branching ivory and ochre mineral veins.',
  },
  {
    id: 'treviso',
    name: 'Treviso',
    shortName: 'Treviso',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'veined',
    surfacePattern: 'veined',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 26500,
    swatchHex: '#E2DDD4',
    veinHex: '#A8A196',
    roughness: 0.11,
    clearcoat: 0.94,
    description:
      'Warm ivory-bone quartz traced with delicate smoky taupe diagonal marble veins.',
  },
  {
    id: 'ultra-white',
    name: 'Ultra White',
    shortName: 'Ultra White',
    slabThickness: '20mm / 30mm Quartz',
    stonePattern: 'veined',
    surfacePattern: 'solid',
    collection: 'Quartz & Sparkle',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 26000,
    swatchHex: '#E3E0DA',
    veinHex: '#D2CFC8',
    roughness: 0.08,
    clearcoat: 0.98,
    description:
      'Smooth monolithic soft warm-white engineered quartz for bright seamless islands.',
  },
  {
    id: 'valenza',
    name: 'Valenza',
    shortName: 'Valenza',
    slabThickness: '20mm Engineered Quartz',
    stonePattern: 'veined',
    surfacePattern: 'marble-bold',
    collection: 'Marble & Onyx',
    sheenLabel: 'Gloss',
    pricePerMeterKES: 28000,
    swatchHex: '#DCD9D0',
    veinHex: '#A5A097',
    roughness: 0.1,
    clearcoat: 0.95,
    description:
      'Warm greige-cream marble quartz patterned with bold wide pewter branching veins.',
  },

  // =========================================================================
  // SOLID TIMBER WORKTOPS (40MM FULL-STAVE HARDWOOD)
  // =========================================================================
  {
    id: 'african-teak',
    name: 'African Teak',
    shortName: 'African Teak',
    slabThickness: '40mm Solid Timber Stave',
    stonePattern: 'granite',
    surfacePattern: 'wood-stave',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 28000,
    swatchHex: '#815924',
    veinHex: '#593B14',
    roughness: 0.44,
    clearcoat: 0.24,
    description:
      'Oiled solid African teak hardwood stave worktop in rich golden-chestnut tones.',
  },
  {
    id: 'oak',
    name: 'Oak',
    shortName: 'Oak',
    slabThickness: '40mm Solid European Oak',
    stonePattern: 'granite',
    surfacePattern: 'wood-plank',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 25500,
    swatchHex: '#BEA082',
    veinHex: '#9C7D5E',
    roughness: 0.46,
    clearcoat: 0.22,
    description:
      'Prime pale European oak timber worktop finished with food-safe matte Danish oil.',
  },
  {
    id: 'walnut',
    name: 'Walnut',
    shortName: 'Walnut',
    slabThickness: '40mm Solid Black Walnut',
    stonePattern: 'granite',
    surfacePattern: 'wood-stave',
    collection: 'Wood & Block',
    sheenLabel: 'Natural Timber',
    pricePerMeterKES: 30500,
    swatchHex: '#744B2F',
    veinHex: '#4B2E1A',
    roughness: 0.42,
    clearcoat: 0.26,
    description:
      'Rich American Black Walnut solid butcher-block staves blending warm amber and dark espresso heartwood.',
  },
];

const WORKTOP_VISUAL_LOOKUP = new Map<string, WorktopVisualSpec>(
  WORKTOP_SEEDS.map((item) => [
    item.id,
    {
      surfacePattern: item.surfacePattern,
      collection: item.collection,
      sheenLabel: item.sheenLabel,
      metalness: item.metalness ?? 0.04,
    },
  ])
);

const EXTRACTED_WORKTOP_SWATCH_IDS = new Set<string>(
  WORKTOP_SEEDS.slice(3).map((item) => item.id)
);

export function getWorktopSwatchUrl(id?: string | null): string | null {
  if (!id || !EXTRACTED_WORKTOP_SWATCH_IDS.has(id)) return null;
  return `/assets/worktops/${id}.png`;
}

export const EXTENDED_COUNTER_MATERIALS: CounterMaterialOption[] = WORKTOP_SEEDS.map(
  (seed, index) => ({
    id: seed.id,
    name: seed.name,
    shortName: seed.shortName,
    slabThickness: seed.slabThickness,
    stonePattern: seed.stonePattern,
    pricePerMeterKES: seed.pricePerMeterKES,
    swatchHex: seed.swatchHex,
    veinHex: seed.veinHex,
    roughness: seed.roughness,
    clearcoat: seed.clearcoat,
    description: seed.description,
    isAvailable: true,
    stockNote: '',
    isCustom: false,
    sortOrder: index + 1,
  })
);

export function resolveWorktopVisualSpec(
  stone?: Pick<
    CounterMaterialOption,
    'id' | 'name' | 'stonePattern' | 'roughness' | 'clearcoat'
  > | null
): WorktopVisualSpec {
  if (!stone) {
    return {
      surfacePattern: 'veined',
      collection: 'Quartz & Sparkle',
      sheenLabel: 'Gloss',
      metalness: 0.04,
    };
  }

  const known = WORKTOP_VISUAL_LOOKUP.get(stone.id);
  if (known) return known;

  const lower = stone.name.toLowerCase();
  const sheenLabel: WorktopFinishSheen =
    lower.includes('oak') ||
    lower.includes('walnut') ||
    lower.includes('beech') ||
    lower.includes('teak')
      ? 'Natural Timber'
      : stone.roughness >= 0.5
      ? 'Matt'
      : stone.roughness >= 0.25
      ? 'Satin'
      : 'Gloss';

  if (lower.includes('block') || lower.includes('beech') || lower.includes('teak')) {
    return {
      surfacePattern: 'wood-stave',
      collection: 'Wood & Block',
      sheenLabel: 'Natural Timber',
      metalness: 0.02,
    };
  }
  if (lower.includes('oak') || lower.includes('walnut')) {
    return {
      surfacePattern: 'wood-plank',
      collection: 'Wood & Block',
      sheenLabel: 'Natural Timber',
      metalness: 0.02,
    };
  }
  if (lower.includes('terrazzo')) {
    return {
      surfacePattern: 'terrazzo',
      collection: 'Concrete & Slate',
      sheenLabel,
      metalness: 0.04,
    };
  }
  if (
    lower.includes('starburst') ||
    lower.includes('crystal') ||
    lower.includes('constellation') ||
    lower.includes('ice') ||
    lower.includes('scorpio') ||
    lower.includes('pearl')
  ) {
    return {
      surfacePattern: 'sparkle',
      collection: 'Quartz & Sparkle',
      sheenLabel,
      metalness: 0.08,
    };
  }
  if (lower.includes('onyx')) {
    return {
      surfacePattern: 'onyx',
      collection: 'Marble & Onyx',
      sheenLabel,
      metalness: 0.04,
    };
  }
  if (lower.includes('travertine')) {
    return {
      surfacePattern: 'travertine',
      collection: 'Marble & Onyx',
      sheenLabel,
      metalness: 0.03,
    };
  }
  if (lower.includes('concrete') || lower.includes('cement')) {
    return {
      surfacePattern: 'concrete',
      collection: 'Concrete & Slate',
      sheenLabel,
      metalness: 0.04,
    };
  }
  if (lower.includes('slate') || lower.includes('oxidized')) {
    return {
      surfacePattern: 'slate',
      collection: 'Concrete & Slate',
      sheenLabel,
      metalness: lower.includes('bronze') ? 0.28 : 0.12,
    };
  }
  if (
    lower.includes('calacatta') ||
    lower.includes('marquina') ||
    lower.includes('statuario') ||
    lower.includes('marble') ||
    lower.includes('enzo') ||
    lower.includes('valenza')
  ) {
    return {
      surfacePattern: 'marble-bold',
      collection: 'Marble & Onyx',
      sheenLabel,
      metalness: 0.04,
    };
  }

  return {
    surfacePattern: stone.stonePattern === 'granite' ? 'granite' : 'veined',
    collection: stone.stonePattern === 'granite' ? 'Concrete & Slate' : 'Quartz & Sparkle',
    sheenLabel,
    metalness: 0.04,
  };
}

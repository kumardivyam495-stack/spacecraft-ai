import type {
  DesignConcept,
  DesignStyleId,
  RoomType,
  SavedProject,
  StyleCatalogItem,
} from '../types/spacecraft';
import { buildDefaultBudgetItems } from '../lib/budget';

export const ASSETS = {
  heroLiving: '/src/assets/images/hero_living_room_1798535230971.jpg',
  roomBefore: '/src/assets/images/room_before_1798535232619.jpg',
  roomAfterJapandi: '/src/assets/images/room_after_japandi_1798535231162.jpg',
  styleScandinavian: '/src/assets/images/style_scandinavian_1798535232412.jpg',
  styleTraditionalIndian: '/src/assets/images/style_traditional_indian_1798535232649.jpg',
  styleMinimalistBedroom: '/src/assets/images/style_minimalist_bedroom_1798535230476.jpg',
} as const;

export const ROOM_TYPES: RoomType[] = [
  'Living Room',
  'Bedroom',
  'Kitchen',
  'Bathroom',
  'Home Office',
  'Dining Room',
  "Kids' Room",
];

export const DESIGN_STYLES: StyleCatalogItem[] = [
  {
    id: 'Japandi',
    name: 'Japandi',
    tagline: 'Quiet warmth through Japanese restraint and Nordic comfort.',
    description:
      'Low-profile timber furniture, limewash plaster, handwoven natural rugs, and generous negative space calibrated for diffused daylight.',
    image: ASSETS.roomAfterJapandi,
    hasDedicatedPhoto: true,
    roomCategories: ['Living Room', 'Bedroom', 'Dining Room', 'Home Office'],
    palette: [
      { name: 'Warm Ivory', hex: '#F3EFE6', usage: 'Limewash walls and ceilings' },
      { name: 'Stone Linen', hex: '#CBBFA9', usage: 'Sofa upholstery and drapery' },
      { name: 'Muted Olive', hex: '#747D64', usage: 'Cushions and botanical accents' },
      { name: 'Natural Oak', hex: '#9E8262', usage: 'Flooring and low joinery' },
    ],
    materials: ['Limewash Plaster', 'White Oak', 'Honed Travertine', 'Raw Linen', 'Handwoven Jute'],
    budgetRange: '₹2,00,000 – ₹6,50,000',
  },
  {
    id: 'Minimalist',
    name: 'Minimalist',
    tagline: 'Architectural clarity stripped down to essential form.',
    description:
      'Concealed storage, continuous natural flooring, restrained tonal palettes, and warm recessed lighting that frames daylight as the centerpiece.',
    image: ASSETS.styleMinimalistBedroom,
    hasDedicatedPhoto: true,
    roomCategories: ['Bedroom', 'Living Room', 'Bathroom', 'Home Office'],
    palette: [
      { name: 'Chalk Plaster', hex: '#F7F5F0', usage: 'Primary wall surfaces' },
      { name: 'Sandstone', hex: '#DDD3C4', usage: 'Floating bedside & stone slabs' },
      { name: 'Sage Mist', hex: '#8A937C', usage: 'Layered bedding & throws' },
      { name: 'Deep Charcoal', hex: '#20221F', usage: 'Window frames & hardware' },
    ],
    materials: ['Fluted Oak', 'Travertine', 'Washed Linen', 'Alabaster Glass', 'Matte Microcement'],
    budgetRange: '₹1,80,000 – ₹5,50,000',
  },
  {
    id: 'Scandinavian',
    name: 'Scandinavian',
    tagline: 'Airy northern light paired with honest pale timber.',
    description:
      'Bleached birch surfaces, sculptural bentwood seating, tactile bouclé and wool weaves, and functional open shelving that feels effortless year-round.',
    image: ASSETS.styleScandinavian,
    hasDedicatedPhoto: true,
    roomCategories: ['Dining Room', 'Living Room', 'Kitchen', "Kids' Room"],
    palette: [
      { name: 'Soft Birch', hex: '#F4F1EA', usage: 'Walls and daylight framing' },
      { name: 'Pale Ash', hex: '#D8C7AE', usage: 'Dining table and shelving' },
      { name: 'Oat Wool', hex: '#E3DCCE', usage: 'Area rugs and upholstery' },
      { name: 'Slate Graphite', hex: '#4B4F48', usage: 'Ceramics and accents' },
    ],
    materials: ['Bleached Birch', 'Wool Bouclé', 'Pleated Linen', 'Ceramic', 'Clear Low-Iron Glass'],
    budgetRange: '₹1,60,000 – ₹5,00,000',
  },
  {
    id: 'Traditional Indian',
    name: 'Traditional Indian',
    tagline: 'Craft heritage interpreted with serene contemporary restraint.',
    description:
      'Seasoned teak carpentry, carved wooden jali screens casting patterned shadows, handloom cottons, aged brass lighting, and cool matte Kota stone.',
    image: ASSETS.styleTraditionalIndian,
    hasDedicatedPhoto: true,
    roomCategories: ['Living Room', 'Dining Room', 'Bedroom'],
    palette: [
      { name: 'Lime Sandstone', hex: '#E6D6BE', usage: 'Textured lime plaster walls' },
      { name: 'Seasoned Teak', hex: '#6E4C32', usage: 'Jali partitions & furniture' },
      { name: 'Aged Brass', hex: '#A58246', usage: 'Pendant lanterns & vessels' },
      { name: 'Olive Silk', hex: '#666E51', usage: 'Handloom cushions' },
    ],
    materials: ['Solid Teak Wood', 'Kota Stone', 'Aged Brass', 'Handloom Cotton', 'Lime Plaster'],
    budgetRange: '₹2,50,000 – ₹8,50,000',
  },
  {
    id: 'Contemporary',
    name: 'Contemporary',
    tagline: 'Sculptural proportion anchored in tactile warm neutrals.',
    description:
      'Current architectural detailing blending monolithic stone coffee tables, modular deep seating, linen drapery, and curated gallery artworks.',
    image: ASSETS.heroLiving,
    hasDedicatedPhoto: true,
    roomCategories: ['Living Room', 'Dining Room', 'Kitchen', 'Home Office'],
    palette: [
      { name: 'Gallery Ivory', hex: '#F7F5F0', usage: 'Ceilings and wall planes' },
      { name: 'Moss Olive', hex: '#5D664E', usage: 'Statement modular seating' },
      { name: 'Warm Camel', hex: '#B99C7A', usage: 'Centre seat & leather detail' },
      { name: 'Smoked Walnut', hex: '#44352A', usage: 'Credenza and timber trim' },
    ],
    materials: ['Smoked Walnut', 'Honed Travertine', 'Performance Linen', 'Brushed Bronze', 'Plaster'],
    budgetRange: '₹2,80,000 – ₹9,00,000',
  },
  {
    id: 'Modern',
    name: 'Modern',
    tagline: 'Crisp horizontal planes balanced with warm organic texture.',
    description:
      'Clean architectural silhouettes, frameless glazing, engineered timber floors, integrated cove illumination, and disciplined furniture spacing.',
    image: '',
    hasDedicatedPhoto: false,
    roomCategories: ['Living Room', 'Kitchen', 'Home Office', 'Bathroom'],
    palette: [
      { name: 'Porcelain White', hex: '#F5F4F0', usage: 'Open wall spans' },
      { name: 'Ash Concrete', hex: '#C2BEB5', usage: 'Feature wall & countertops' },
      { name: 'Dark Charcoal', hex: '#2A2C29', usage: 'Linear frames and lighting' },
      { name: 'Warm Teak', hex: '#8F6A47', usage: 'Cabinetry & warmth' },
    ],
    materials: ['Engineered Oak', 'Matte Laminate', 'Quartz Stone', 'Powder-Coated Steel', 'Tinted Glass'],
    budgetRange: '₹2,20,000 – ₹7,00,000',
  },
  {
    id: 'Luxury',
    name: 'Luxury',
    tagline: 'Quiet opulence driven by natural stone and bespoke joinery.',
    description:
      'Book-matched Italian marble, fluted walnut paneling, warm alabaster sconces, custom wool-silk carpets, and understated antique brass hardware.',
    image: '',
    hasDedicatedPhoto: false,
    roomCategories: ['Living Room', 'Bedroom', 'Bathroom', 'Dining Room'],
    palette: [
      { name: 'Alabaster Cream', hex: '#F6F2E9', usage: 'Main plaster surfaces' },
      { name: 'Calacatta Vein', hex: '#CFC7BA', usage: 'Marble slabs & hearths' },
      { name: 'Espresso Walnut', hex: '#3E3128', usage: 'Paneling and millwork' },
      { name: 'Burnished Brass', hex: '#9D8352', usage: 'Hardware & luminaire trim' },
    ],
    materials: ['Italian Marble', 'Fluted Walnut', 'Alabaster', 'Silk-Wool Blend', 'Burnished Brass'],
    budgetRange: '₹5,00,000 – ₹18,00,000',
  },
  {
    id: 'Industrial',
    name: 'Industrial',
    tagline: 'Honest structural textures tempered by warm daylight.',
    description:
      'Lime-finished concrete ceilings, blackened steel partitions, reclaimed hardwood tables, woven leather accents, and directional architectural spotlights.',
    image: '',
    hasDedicatedPhoto: false,
    roomCategories: ['Home Office', 'Living Room', 'Kitchen'],
    palette: [
      { name: 'Raw Plaster', hex: '#DDD9D1', usage: 'Exposed concrete & walls' },
      { name: 'Blackened Steel', hex: '#282A28', usage: 'Grid glazing & shelving' },
      { name: 'Saddle Leather', hex: '#7A5438', usage: 'Accent seating' },
      { name: 'Aged Olive', hex: '#5D6352', usage: 'Textiles & planters' },
    ],
    materials: ['Exposed Concrete', 'Blackened Steel', 'Reclaimed Timber', 'Full-Grain Leather', 'Wired Glass'],
    budgetRange: '₹2,00,000 – ₹6,00,000',
  },
  {
    id: 'Bohemian',
    name: 'Bohemian',
    tagline: 'Collected global craft layered in breathable earth tones.',
    description:
      'Hand-knotted dhurries, cane and rattan silhouettes, block-printed cotton cushions, terracotta planters, and sunlit window seating.',
    image: '',
    hasDedicatedPhoto: false,
    roomCategories: ['Bedroom', 'Living Room', "Kids' Room"],
    palette: [
      { name: 'Sunlit Linen', hex: '#F3EEE3', usage: 'Walls and base curtains' },
      { name: 'Natural Cane', hex: '#C6A982', usage: 'Woven chairs & pendants' },
      { name: 'Clay Earth', hex: '#A46A4F', usage: 'Terracotta pottery' },
      { name: 'Eucalyptus', hex: '#6F7C66', usage: 'Indoor foliage & cushions' },
    ],
    materials: ['Rattan & Cane', 'Handwoven Cotton', 'Terracotta', 'Mango Wood', 'Jute Rug'],
    budgetRange: '₹1,20,000 – ₹4,00,000',
  },
  {
    id: 'Mid-Century Modern',
    name: 'Mid-Century Modern',
    tagline: 'Timeless tapered woodwork and balanced geometric poise.',
    description:
      'Warm walnut sideboards, curved lounge armchairs, sculptural opal-glass globes, olive upholstery, and graphic woven rugs.',
    image: '',
    hasDedicatedPhoto: false,
    roomCategories: ['Living Room', 'Dining Room', 'Home Office'],
    palette: [
      { name: 'Warm Chalk', hex: '#F5F2EA', usage: 'Clean gallery backdrop' },
      { name: 'Mid-Tone Walnut', hex: '#765236', usage: 'Credenzas & chair frames' },
      { name: 'Avocado Olive', hex: '#697253', usage: 'Upholstered lounge chair' },
      { name: 'Ochre Brass', hex: '#B98E4A', usage: 'Lighting & hardware' },
    ],
    materials: ['Solid Walnut', 'Opal Glass', 'Wool Felt', 'Brushed Brass', 'Cork & Terrazzo'],
    budgetRange: '₹2,40,000 – ₹7,50,000',
  },
];

export const FEATURED_TRANSFORMATIONS = [
  {
    id: 'featured-japandi',
    title: 'Bandra West Apartment Lounge',
    roomType: 'Living Room' as RoomType,
    style: 'Japandi' as DesignStyleId,
    area: '240 sq ft',
    budgetInr: 320000,
    beforeImage: ASSETS.roomBefore,
    afterImage: ASSETS.roomAfterJapandi,
    summary:
      'Replaced harsh tube lighting, glossy tiles, and a heavy leather sofa with limewash plaster, wide-plank oak, sheer floor-to-ceiling drapery, and a sculpted travertine centerpiece.',
  },
  {
    id: 'featured-indian',
    title: 'Indiranagar Heritage Sitting Room',
    roomType: 'Living Room' as RoomType,
    style: 'Traditional Indian' as DesignStyleId,
    area: '280 sq ft',
    budgetInr: 480000,
    beforeImage: ASSETS.roomBefore,
    afterImage: ASSETS.styleTraditionalIndian,
    summary:
      'Introduced a carved teak jali divider to soften afternoon glare, anchored by cool Kota stone flooring, raw handloom upholstery, and an aged brass pendant lantern.',
  },
  {
    id: 'featured-bedroom',
    title: 'Koramangala Quiet Suite',
    roomType: 'Bedroom' as RoomType,
    style: 'Minimalist' as DesignStyleId,
    area: '180 sq ft',
    budgetInr: 260000,
    beforeImage: ASSETS.roomBefore,
    afterImage: ASSETS.styleMinimalistBedroom,
    summary:
      'Frameless vertical oak slat paneling hides indirect 2700K strip illumination beside floating travertine nightstands and breathable olive-sage linen bedding.',
  },
];

export const SAMPLE_DEMO_CONCEPT: DesignConcept = {
  roomAnalysis:
    'The existing living room benefits from a generous rear window wall offering balanced natural light, though the overhead cool-white fluorescent tube flattens depth and the glossy cream ceramic tiles amplify glare. The bulky dark sofa visually narrows the left wall, while exposed cables along the opposite elevation create visual noise.',
  conceptTitle: 'Quiet Courtyard Japandi Lounge',
  designConcept:
    'Transform the linear room into an unhurried sanctuary by replacing reflective tile finishes with matte wide-plank oak, washing the perimeter in breathable warm ivory lime plaster, and anchoring the seating zone with a low stone-beige linen sectional. Floor-to-ceiling sheer curtains draw the eye upward, softening daylight across honed travertine and handwoven jute.',
  colorPalette: [
    { name: 'Warm Ivory Plaster', hex: '#F3EFE6', usage: 'Walls and ceiling planes for soft bounce light' },
    { name: 'Stone Linen', hex: '#CBBFA9', usage: 'Modular linen sofa and floor-length drapery' },
    { name: 'Muted Olive', hex: '#747D64', usage: 'Accent cushions and olive tree foliage' },
    { name: 'Honey White Oak', hex: '#A58B69', usage: 'Flooring, bench, and framed artwork' },
    { name: 'Charcoal Iron', hex: '#282A27', usage: 'Slim window mullions and console base' },
  ],
  materials: [
    {
      name: 'Matte Engineered White Oak Flooring',
      category: 'Wood',
      application: 'Continuous floor plane over existing tile',
      reason: 'Neutralizes glossy glare and adds tactile warmth suitable for barefoot Indian apartments.',
      estimatedPriceInr: 52000,
      affordableAlternative: 'High-pressure matte oak-grain AC4 laminate flooring (~₹28,000).',
    },
    {
      name: 'Breathable Limewash Plaster Finish',
      category: 'Wall Finish',
      application: 'All four perimeter walls and ceiling',
      reason: 'Creates subtle hand-brushed tonal movement that softens shifting daylight.',
      estimatedPriceInr: 26000,
      affordableAlternative: 'Low-VOC velvet matte emulsion in warm ivory (~₹14,000).',
    },
    {
      name: 'Honed Beige Travertine Slab',
      category: 'Stone / Marble',
      application: 'Oval sculptural coffee table top',
      reason: 'Grounds the centre of the room without visually cluttering the walking path.',
      estimatedPriceInr: 28000,
      affordableAlternative: 'Matte travertine-look sintered stone or porcelain top (~₹14,500).',
    },
    {
      name: 'Handwoven Jute & Wool Flatweave',
      category: 'Sustainable Fabric',
      application: 'Seating zone area rug (8 × 10 ft)',
      reason: 'Absorbs echo in rectangular rooms and defines the conversation zone organically.',
      estimatedPriceInr: 18500,
      affordableAlternative: 'Power-loomed cotton dhurrie in natural oat (~₹7,500).',
    },
    {
      name: 'Unbleached Belgian-Style Linen',
      category: 'Fabric',
      application: 'Floor-to-ceiling sheer window curtains',
      reason: 'Diffuses harsh afternoon glare while preserving outdoor daylight and vertical height.',
      estimatedPriceInr: 16000,
      affordableAlternative: 'Indian handloom cotton-linen blend sheers (~₹8,500).',
    },
    {
      name: 'Blackened Mild Steel & Frosted Glass',
      category: 'Metal & Glass',
      application: 'Slim console frame and window muntins',
      reason: 'Adds crisp architectural rhythm against soft ivory and timber surfaces.',
      estimatedPriceInr: 14000,
      affordableAlternative: 'Matte powder-coated aluminium frame (~₹8,000).',
    },
  ],
  furniture: [
    {
      name: 'Low Modular Linen L-Sofa',
      material: 'Kiln-dried hardwood frame, textured stone linen upholstery',
      dimensions: '240 × 155 × 72 cm',
      estimatedPriceInr: 78000,
      reason: 'Low backrest keeps the room feeling taller and opens sightlines toward the window.',
      affordableAlternative: 'Compact 3-seater timber-frame sofa with matching ottoman (~₹42,000).',
    },
    {
      name: 'Organic Oval Travertine Coffee Table',
      material: 'Honed travertine top with recessed timber plinth',
      dimensions: '115 × 68 × 34 cm',
      estimatedPriceInr: 28000,
      reason: 'Rounded edges ease circulation through a narrow rectangular apartment layout.',
      affordableAlternative: 'Solid ash wood curved coffee table with matte seal (~₹14,000).',
    },
    {
      name: 'Minimalist Solid Oak Entry Bench',
      material: 'Seasoned white oak with mortise joinery',
      dimensions: '120 × 34 × 44 cm',
      estimatedPriceInr: 14500,
      reason: 'Provides flexible extra seating or display surface along the right wall without bulk.',
      affordableAlternative: 'Rubberwood slatted bench with natural oil finish (~₹7,200).',
    },
    {
      name: 'Slim Blackened Steel Media Console',
      material: 'Powder-coated steel sheet with concealed cable channel',
      dimensions: '150 × 35 × 58 cm',
      estimatedPriceInr: 21000,
      reason: 'Replaces the tall dark cabinet and conceals visible wall cords cleanly.',
      affordableAlternative: 'Fluted charcoal laminate floating wall shelf (~₹10,500).',
    },
  ],
  layoutSuggestions: [
    'Position the low L-sofa flush along the left wall facing inward to preserve an unobstructed 3.5-foot walkway toward the window.',
    'Mount the curtain track directly on the ceiling line to visually raise room height by 12–15%.',
    'Replace the bulky right-hand cabinet with a narrow floating console and hide all electrical cords inside a recessed conduit.',
    'Keep a 45 cm gap between the sofa front edge and the oval coffee table for comfortable movement.',
  ],
  lightingRecommendations: [
    'Remove the single overhead cool-white tube light and install a sculptural rice-paper pendant centered over the coffee table with a warm 2700K dimmable bulb.',
    'Add discreet perimeter cove LED strips (3000K, high CRI ≥ 90) along the curtain pelmet for gentle evening glow.',
    'Balance the window corner with a warm ceramic table lamp on the narrow console for layered eye-level illumination.',
  ],
  spaceOptimization: [
    'Use a low-profile chaise module rather than separate armchairs to maximize seating without crowding the central floor.',
    'Float the rug generously beneath the front legs of the sofa so the entire room reads as one cohesive zone.',
    'Introduce a tall potted olive or ficus near the sunlit right jamb to draw attention outward rather than toward wall corners.',
  ],
};

export function createSampleDemoProject(
  overrides: Partial<SavedProject> = {},
): SavedProject {
  const budget = overrides.targetBudgetInr ?? 320000;
  const roomType = overrides.roomType ?? 'Living Room';
  const style = (overrides.style ?? 'Japandi') as DesignStyleId;
  const styleMeta = DESIGN_STYLES.find((s) => s.id === style) ?? DESIGN_STYLES[0];

  const fallbackAfterImage =
    style === 'Traditional Indian'
      ? ASSETS.styleTraditionalIndian
      : style === 'Minimalist'
        ? ASSETS.styleMinimalistBedroom
        : style === 'Scandinavian'
          ? ASSETS.styleScandinavian
          : style === 'Contemporary'
            ? ASSETS.heroLiving
            : ASSETS.roomAfterJapandi;

  const afterImage = overrides.redesignedImage || fallbackAfterImage;

  const isDefaultJapandiLiving = style === 'Japandi' && roomType === 'Living Room';

  const tailoredConcept: DesignConcept = isDefaultJapandiLiving
    ? {
        ...SAMPLE_DEMO_CONCEPT,
        conceptTitle: 'Quiet Courtyard Japandi Lounge',
      }
    : {
        ...SAMPLE_DEMO_CONCEPT,
        conceptTitle: `${style} ${roomType} Concept`,
        roomAnalysis: `This ${roomType.toLowerCase()} benefits from natural wall daylight that can be elevated by clarifying circulation paths, replacing harsh overhead illumination with warm 2700K layers, and anchoring the perimeter with ${styleMeta.materials.slice(0, 2).join(' and ').toLowerCase()}.`,
        designConcept: `${styleMeta.description} Adapted thoughtfully for a ${roomType.toLowerCase()} within an indicative budget of INR ${budget.toLocaleString('en-IN')}, pairing ${styleMeta.palette.map((c) => c.name.toLowerCase()).slice(0, 3).join(', ')} tones with tactile ${styleMeta.materials.slice(0, 3).join(', ').toLowerCase()}.`,
        colorPalette: styleMeta.palette.map((p) => ({ ...p })),
      };

  return {
    name: overrides.name ?? `${style} ${roomType} Sample`,
    roomType,
    style,
    unit: overrides.unit ?? 'ft',
    length: overrides.length ?? '18',
    width: overrides.width ?? '13',
    height: overrides.height ?? '10',
    targetBudgetInr: budget,
    furniturePreferences: overrides.furniturePreferences ?? 'Well-proportioned pieces tailored to circulation',
    preferredColors: overrides.preferredColors ?? styleMeta.palette.map((c) => c.name).join(', '),
    materialPreferences: overrides.materialPreferences ?? styleMeta.materials.slice(0, 4).join(', '),
    keepExistingFurniture: overrides.keepExistingFurniture ?? false,
    additionalInstructions: overrides.additionalInstructions ?? '',
    originalImage: overrides.originalImage || ASSETS.roomBefore,
    redesignedImage: afterImage,
    sourceType: 'demo',
    conceptJson: tailoredConcept,
    budgetItems: overrides.budgetItems ?? buildDefaultBudgetItems(budget, roomType),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

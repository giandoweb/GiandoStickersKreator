import demoGrid3dUrl from '../assets/images/demo_sticker_grid_3d_1798008336867.jpg';
import demoGridChibiUrl from '../assets/images/demo_sticker_grid_chibi_1798008334608.jpg';
import samplePortraitUrl from '../assets/images/sample_portrait_photo_1798008335658.jpg';
import type { ExpressionPackPreset, StickerStylePreset } from '../types';

export const DEMO_ASSETS = {
  samplePortrait: {
    url: samplePortraitUrl,
    name: 'Ritratto di esempio',
  },
  demoGrids: [
    {
      id: 'demo-3d-coffee',
      title: 'Caffè & Reazioni (3D Clay)',
      subtitle: 'Griglia 3×3 pronta per testare ritaglio e trasparenza in Modalità Locale',
      url: demoGrid3dUrl,
      styleId: 'clay-3d',
      packId: 'daily-reactions',
      packName: 'Espresso Mood',
      publisher: 'StickerGrid WA Demo',
      bgColor: '#ffffff',
      tolerance: 26,
    },
    {
      id: 'demo-chibi-cat',
      title: 'Gatto Chibi (Kawaii)',
      subtitle: '9 espressioni vettoriali su fondo bianco pulito, zero crediti AI',
      url: demoGridChibiUrl,
      styleId: 'chibi-kawaii',
      packId: 'daily-reactions',
      packName: 'Micio Express',
      publisher: 'StickerGrid WA Demo',
      bgColor: '#ffffff',
      tolerance: 24,
    },
  ],
} as const;

export const STICKER_STYLES: StickerStylePreset[] = [
  {
    id: 'clay-3d',
    name: '3D Clay / Pixar',
    subtitle: 'Volumi morbidi, luci da studio',
    promptDirective:
      'Stylized 3D clay figurine Pixar-inspired character render, soft tactile matte clay textures, warm rim lighting, expressive oversized eyes and facial features, rich studio colors.',
    swatches: ['#F59E0B', '#D97706', '#292524'],
    suggestedOutline: true,
    defaultStrokeWidth: 10,
  },
  {
    id: 'chibi-kawaii',
    name: 'Chibi / Kawaii',
    subtitle: 'Proporzioni mini, tratto pulito',
    promptDirective:
      'Adorable chibi kawaii sticker illustration with compact cute proportions, bold clean dark outlines, glossy expressive eyes, vibrant flat cel-shading.',
    swatches: ['#EC4899', '#F472B6', '#1F2937'],
    suggestedOutline: true,
    defaultStrokeWidth: 12,
  },
  {
    id: 'anime',
    name: 'Anime',
    subtitle: 'Cel-shading nitido ed espressivo',
    promptDirective:
      'Modern high-contrast Japanese anime sticker art, crisp clean ink lineart, dramatic dynamic shading, expressive emotive manga visual cues.',
    swatches: ['#3B82F6', '#60A5FA', '#111827'],
    suggestedOutline: true,
    defaultStrokeWidth: 10,
  },
  {
    id: 'italian-comic',
    name: 'Fumetto Italiano / BD',
    subtitle: 'Linea chiara europea, inchiostro vivo',
    promptDirective:
      'European Bande Dessinée and classic Italian comic book style (ligne claire), crisp confident black ink contours, flat harmonious retro-modern colors, witty cartoon expressiveness.',
    swatches: ['#EF4444', '#F59E0B', '#1E293B'],
    suggestedOutline: true,
    defaultStrokeWidth: 10,
  },
  {
    id: 'vector-flat',
    name: 'Vector Flat',
    subtitle: 'Forme geometriche e bordo netto',
    promptDirective:
      'Clean contemporary flat vector sticker design, simplified geometric silhouettes, bold saturated palette, minimal gradients, crisp edges ready for die-cut sticker border.',
    swatches: ['#22C55E', '#14B8A6', '#0F172A'],
    suggestedOutline: true,
    defaultStrokeWidth: 14,
  },
  {
    id: 'sketch-ink',
    name: 'Sketch / Inchiostro',
    subtitle: 'Tratteggio grafico ed energia a mano',
    promptDirective:
      'Expressive hand-drawn ink sketch illustration with energetic cross-hatching lines, bold brush contours, selective spot color accents on stark contrast.',
    swatches: ['#E2E8F0', '#94A3B8', '#09090B'],
    suggestedOutline: true,
    defaultStrokeWidth: 10,
  },
  {
    id: 'pixel-art',
    name: 'Pixel Art',
    subtitle: 'Sprite 16-bit retrò ben definiti',
    promptDirective:
      'Crisp 16-bit retro pixel art sticker sprites, sharp pixel grid edges, limited vivid arcade palette, bold dark pixel outline, nostalgic charm.',
    swatches: ['#8B5CF6', '#38BDF8', '#18181B'],
    suggestedOutline: true,
    defaultStrokeWidth: 8,
  },
  {
    id: 'watercolor-pop',
    name: 'Acquerello Pop',
    subtitle: 'Macchie luminose e contorno sottile',
    promptDirective:
      'Vibrant pop watercolor illustration style, luminous translucent color washes, delicate playful ink contour lines, crisp artistic edge suitable for die-cut stickers.',
    swatches: ['#F43F5E', '#FBBF24', '#0EA5E9'],
    suggestedOutline: true,
    defaultStrokeWidth: 12,
  },
];

export const EXPRESSION_PACKS: ExpressionPackPreset[] = [
  {
    id: 'daily-reactions',
    name: 'Reazioni Quotidiane',
    description: 'Esclamazioni universali per rispondere al volo in chat',
    items: [
      { index: 0, label: 'Pollici su', emoji: '👍', scenePrompt: 'ecstatic laughing double thumbs up' },
      { index: 1, label: 'Caffè subito', emoji: '☕', scenePrompt: 'happily holding an espresso cup wide awake' },
      { index: 2, label: 'Facepalm', emoji: '🤦', scenePrompt: 'dramatic comedic facepalm eyes squeezed shut' },
      { index: 3, label: 'Scioccato', emoji: '😱', scenePrompt: 'shocked jaw dropped hands on cheeks' },
      { index: 4, label: 'Occhiolino', emoji: '😉', scenePrompt: 'cheeky winking smirk doing finger guns' },
      { index: 5, label: 'Innamorato', emoji: '😍', scenePrompt: 'heart eyes blowing a kiss with floating hearts' },
      { index: 6, label: 'Sonno / Lunedì', emoji: '🥱', scenePrompt: 'sleepy grumpy sipping coffee tired mood' },
      { index: 7, label: 'Evviva!', emoji: '🎉', scenePrompt: 'celebrating raising both hands with tiny confetti' },
      { index: 8, label: 'Cool / Top', emoji: '😎', scenePrompt: 'cool dark sunglasses confident approving smirk' },
    ],
  },
  {
    id: 'office-irony',
    name: 'Ironia & Ufficio',
    description: 'Call infinite, scadenze, caffè e sopravvivenza lavorativa',
    items: [
      { index: 0, label: 'Va bene così', emoji: '🙂', scenePrompt: 'forced polite awkward smile holding a mug' },
      { index: 1, label: 'Altra call?', emoji: '🎧', scenePrompt: 'wearing headset looking utterly exhausted dramatic sigh' },
      { index: 2, label: 'Genio!', emoji: '💡', scenePrompt: 'excited lightbulb moment pointing upward' },
      { index: 3, label: 'Panico scadenza', emoji: '🔥', scenePrompt: 'frantic panic hands on head eyes wide sweating' },
      { index: 4, label: 'In pausa', emoji: '☕', scenePrompt: 'sneaking away holding coffee cup quietly smiling' },
      { index: 5, label: 'Fatto!', emoji: '✅', scenePrompt: 'proud victorious pose crossing arms beaming' },
      { index: 6, label: 'Sto guardando', emoji: '👀', scenePrompt: 'peeking suspicious side-eye skeptical expression' },
      { index: 7, label: 'Certo, come no', emoji: '🙄', scenePrompt: 'exaggerated playful eye roll crossed arms' },
      { index: 8, label: 'Alle 18:00 spengo', emoji: '🚀', scenePrompt: 'wearing sunglasses waving goodbye joyfully' },
    ],
  },
  {
    id: 'party-cheers',
    name: 'Feste & Brindisi',
    description: 'Compleanni, aperitivi, weekend e buone notizie',
    items: [
      { index: 0, label: 'Cin cin!', emoji: '🥂', scenePrompt: 'cheerful toast raising a sparkling glass smiling' },
      { index: 1, label: 'Auguri!', emoji: '🎂', scenePrompt: 'holding a small festive cupcake with candle smiling' },
      { index: 2, label: 'Party time', emoji: '🥳', scenePrompt: 'wearing party hat blowing confetti horn laughing' },
      { index: 3, label: 'Ballo scatenato', emoji: '💃', scenePrompt: 'joyful funny dancing arms raised beaming' },
      { index: 4, label: 'Aperitivo?', emoji: '🍹', scenePrompt: 'cheeky eyebrow raise holding orange spritz glass' },
      { index: 5, label: 'Risata epica', emoji: '😂', scenePrompt: 'laughing out loud crying joyful tears' },
      { index: 6, label: 'Regalo per te', emoji: '🎁', scenePrompt: 'offering a small wrapped gift box warmly' },
      { index: 7, label: 'Weekend!', emoji: '🌞', scenePrompt: 'relaxed sunglasses big grin hands behind head' },
      { index: 8, label: 'Grazie mille', emoji: '🙏', scenePrompt: 'heartfelt smiling hands together grateful bow' },
    ],
  },
  {
    id: 'sport-effort',
    name: 'Sport & Fatica',
    description: 'Allenamento, determinazione, sudore e grandi traguardi',
    items: [
      { index: 0, label: 'Carico!', emoji: '💪', scenePrompt: 'flexing bicep determined fired-up grin' },
      { index: 1, label: 'Sfinito', emoji: '🥵', scenePrompt: 'exhausted panting wipe forehead towel around neck' },
      { index: 2, label: 'Corro!', emoji: '🏃', scenePrompt: 'energetic running forward motion lines smiling' },
      { index: 3, label: 'Idratarsi', emoji: '💧', scenePrompt: 'drinking happily from a sports water bottle' },
      { index: 4, label: 'Vittoria!', emoji: '🏆', scenePrompt: 'lifting small gold trophy cheering joyfully' },
      { index: 5, label: 'Concentrato', emoji: '😤', scenePrompt: 'focused determined glare wearing headband' },
      { index: 6, label: 'Da domani', emoji: '🛋️', scenePrompt: 'sheepish shrug holding snack smiling' },
      { index: 7, label: 'Batti cinque', emoji: '🙌', scenePrompt: 'offering energetic double high five big smile' },
      { index: 8, label: 'Zero dolori', emoji: '⚡', scenePrompt: 'confident pose sunglasses sparkling energy' },
    ],
  },
  {
    id: 'morning-night',
    name: 'Buongiorno / Notte',
    description: 'Saluti affettuosi dall’alba al cuscino',
    items: [
      { index: 0, label: 'Buongiorno!', emoji: '☀️', scenePrompt: 'bright smiling waving hand morning sunshine energy' },
      { index: 1, label: 'Colazione?', emoji: '🥐', scenePrompt: 'happy holding warm croissant and coffee cup' },
      { index: 2, label: 'Ancora 5 min', emoji: '😴', scenePrompt: 'eyes closed hugging tiny pillow half asleep' },
      { index: 3, label: 'Arrivo!', emoji: '👋', scenePrompt: 'friendly hurried wave bright reassuring smile' },
      { index: 4, label: 'Ti penso', emoji: '💛', scenePrompt: 'gentle warm smile hands over heart' },
      { index: 5, label: 'Buon pranzo', emoji: '🍝', scenePrompt: 'delighted smiling holding fork ready to eat' },
      { index: 6, label: 'Relax serale', emoji: '🍵', scenePrompt: 'cozy calm smile holding warm tea mug' },
      { index: 7, label: 'Buonanotte', emoji: '🌙', scenePrompt: 'peaceful sleepy smile gentle wave goodnight' },
      { index: 8, label: 'Sogni d’oro', emoji: '✨', scenePrompt: 'dreamy happy eyes closed tiny star sparkle' },
    ],
  },
];

export function buildGridPrompt(
  style: StickerStylePreset,
  pack: ExpressionPackPreset,
  customPrompt: string,
  backgroundHex: string
): string {
  const cellLines = pack.items
    .map((item, idx) => `${idx + 1}) ${item.scenePrompt}`)
    .join('; ');

  const extra = customPrompt.trim()
    ? `\nAdditional user customization: ${customPrompt.trim()}.`
    : '';

  const bgDescription =
    backgroundHex.toLowerCase() === '#00ff00'
      ? 'pure flat chroma-key bright green background (#00FF00)'
      : 'pure flat solid white background (#FFFFFF)';

  return [
    'Transform the main subject from the uploaded reference photo into a cohesive 3x3 sprite sheet grid containing EXACTLY 9 distinct die-cut messaging stickers (3 rows by 3 columns).',
    'Preserve the recognizable identity, facial features, hair, glasses/accessories, and general vibe of the subject across ALL 9 cells.',
    `Visual style: ${style.promptDirective}`,
    `Layout rules: Strictly 3 rows × 3 columns, perfectly aligned square cells with wide generous empty margins between every single sticker. ZERO overlapping parts, ZERO grid borders or divider lines, ZERO background shadows, ZERO watermarks, ZERO extra text labels unless explicitly requested below.`,
    `Background: ${bgDescription} everywhere outside the 9 sticker characters so they can be cleanly cut out.`,
    `The 9 expressions in reading order (top-left to bottom-right): ${cellLines}.`,
    extra,
  ]
    .filter(Boolean)
    .join('\n');
}

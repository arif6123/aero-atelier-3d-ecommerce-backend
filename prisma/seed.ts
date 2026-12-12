import { PrismaClient, PromoDiscountType, OrderStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SHEET_A =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png';
const SHEET_B =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png';
const VOLT_SINGLE =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_064931_d6df0d15-119a-4b3c-92ab-fa3f5edaa476.png';

const THEMES = [
  { name: 'Glacier', bgA: '#9AA8BD', bgB: '#E2E8F1', bgDeep: '#6F7F99', glow: '#F2F6FB', ink: '#1E2A44', sub: '#3E4E6A', esp: '#1E2A44', gold: '#A9C3E6', burnt: '#5E7690', tip: '#7FA6D6', pale: '#EEF2F8', sh: '#1E2A44', disc: '#EAF0F7', keyInk: '#1E2A44', hexS: '#1E2A44', dark: false },
  { name: 'Aqua', bgA: '#7DB4D6', bgB: '#DDEFF8', bgDeep: '#4C8DB8', glow: '#F0FAFF', ink: '#12304A', sub: '#2D5470', esp: '#12304A', gold: '#6FE0DE', burnt: '#1E6E74', tip: '#3CC1C0', pale: '#EAF6FC', sh: '#12304A', disc: '#E6F4FA', keyInk: '#12304A', hexS: '#12304A', dark: false },
  { name: 'Olive', bgA: '#BFAF78', bgB: '#EFE6C6', bgDeep: '#9A8A50', glow: '#FBF6E2', ink: '#33300F', sub: '#57532A', esp: '#33300F', gold: '#D9D08A', burnt: '#5F6A2E', tip: '#A3B04E', pale: '#F8F3DE', sh: '#3D3510', disc: '#F3EEDB', keyInk: '#33300F', hexS: '#33300F', dark: false },
  { name: 'Volt', bgA: '#2B2D2A', bgB: '#4A4D47', bgDeep: '#1A1B19', glow: '#5E625A', ink: '#F1F0E6', sub: '#B9BBAE', esp: '#1E1E1E', gold: '#C8F04A', burnt: '#C8F04A', tip: '#C8F04A', pale: '#E4F5A8', sh: '#000000', disc: '#ECEDE6', keyInk: '#1E1E1E', hexS: '#C8F04A', dark: true },
  { name: 'Sandstone', bgA: '#D2A47A', bgB: '#F4DEC4', bgDeep: '#B07E52', glow: '#FFF0DE', ink: '#3B2416', sub: '#6A4630', esp: '#3B2416', gold: '#E8BE8C', burnt: '#7A4A2A', tip: '#C98A55', pale: '#FBEBDA', sh: '#5A3418', disc: '#F6ECE2', keyInk: '#3B2416', hexS: '#3B2416', dark: false },
  { name: 'Ember', bgA: '#EC8961', bgB: '#FBCDAA', bgDeep: '#CD5C34', glow: '#FFE2C8', ink: '#2A1A14', sub: '#5A3426', esp: '#3A1D0E', gold: '#F6A35C', burnt: '#C2461A', tip: '#FF8A3C', pale: '#FCE4D4', sh: '#78280E', disc: '#F4E9E2', keyInk: '#2A1A14', hexS: '#3A1D0E', dark: false },
  { name: 'Coral', bgA: '#E9705F', bgB: '#FCCBC0', bgDeep: '#C94A3C', glow: '#FFE4DC', ink: '#4A1410', sub: '#7A2C24', esp: '#4A1410', gold: '#FF9C88', burnt: '#B8322A', tip: '#FF6F5B', pale: '#FDE3DC', sh: '#7A1E14', disc: '#FAEAE6', keyInk: '#4A1410', hexS: '#4A1410', dark: false },
  { name: 'Rose', bgA: '#E99CB1', bgB: '#FBDDE6', bgDeep: '#CC6F8A', glow: '#FFF0F4', ink: '#4A1626', sub: '#7A3A4E', esp: '#4A1626', gold: '#F7A9BE', burnt: '#D0607A', tip: '#E57D98', pale: '#FDEAF0', sh: '#6E2238', disc: '#FBEFF3', keyInk: '#4A1626', hexS: '#4A1626', dark: false },
  { name: 'Burgundy', bgA: '#B5586B', bgB: '#EDB5C0', bgDeep: '#8E3446', glow: '#F8DDE3', ink: '#3A0E18', sub: '#5E2232', esp: '#3A0E18', gold: '#F3C3C8', burnt: '#6E1F2E', tip: '#D9707F', pale: '#F6DCE1', sh: '#4A0E1C', disc: '#F6E8EB', keyInk: '#3A0E18', hexS: '#3A0E18', dark: false },
  { name: 'Lavender', bgA: '#AA97DD', bgB: '#E8DFF8', bgDeep: '#8670C4', glow: '#F6F1FF', ink: '#2A1E52', sub: '#4C3E7A', esp: '#2A1E52', gold: '#C9B8F2', burnt: '#6A4FB8', tip: '#9A80E0', pale: '#F1ECFC', sh: '#2A1E52', disc: '#F1ECFA', keyInk: '#2A1E52', hexS: '#2A1E52', dark: false },
  { name: 'Navy', bgA: '#22305E', bgB: '#3E5191', bgDeep: '#141D3E', glow: '#5468A8', ink: '#F4EFE2', sub: '#B9C0D8', esp: '#1D2C5A', gold: '#F4C430', burnt: '#F4C430', tip: '#F4C430', pale: '#F4D35E', sh: '#05091A', disc: '#E9ECF4', keyInk: '#1D2C5A', hexS: '#F4C430', dark: true },
  { name: 'Panda', bgA: '#A9A9A9', bgB: '#EFEFEF', bgDeep: '#858585', glow: '#FFFFFF', ink: '#151515', sub: '#444444', esp: '#151515', gold: '#E6E6E6', burnt: '#151515', tip: '#5A5A5A', pale: '#F4F4F4', sh: '#111111', disc: '#F2F2F2', keyInk: '#151515', hexS: '#151515', dark: false },
];

const SIZES = [
  { us: '7', eu: '40', cm: '25.0', defaultStock: 'IN STOCK', sortOrder: 1, stockNum: 14 },
  { us: '7.5', eu: '40.5', cm: '25.5', defaultStock: 'IN STOCK', sortOrder: 2, stockNum: 12 },
  { us: '8', eu: '41', cm: '26.0', defaultStock: 'IN STOCK', sortOrder: 3, stockNum: 15 },
  { us: '8.5', eu: '42', cm: '26.5', defaultStock: '3 LEFT', sortOrder: 4, stockNum: 3 },
  { us: '9', eu: '42.5', cm: '27.0', defaultStock: 'IN STOCK', sortOrder: 5, stockNum: 18 },
  { us: '9.5', eu: '43', cm: '27.5', defaultStock: 'IN STOCK', sortOrder: 6, stockNum: 11 },
  { us: '10', eu: '44', cm: '28.0', defaultStock: 'IN STOCK', sortOrder: 7, stockNum: 16 },
  { us: '10.5', eu: '44.5', cm: '28.5', defaultStock: '2 LEFT', sortOrder: 8, stockNum: 2 },
  { us: '11', eu: '45', cm: '29.0', defaultStock: 'IN STOCK', sortOrder: 9, stockNum: 10 },
  { us: '11.5', eu: '45.5', cm: '29.5', defaultStock: 'IN STOCK', sortOrder: 10, stockNum: 9 },
  { us: '12', eu: '46', cm: '30.0', defaultStock: '4 LEFT', sortOrder: 11, stockNum: 4 },
  { us: '13', eu: '47.5', cm: '31.0', defaultStock: 'IN STOCK', sortOrder: 12, stockNum: 8 },
];

const PRODUCTS = [
  { num: '01', themeName: 'Glacier', model: 'Polar Glide', cat: 'Sneakers', gender: 'men', price: 148, isNew: false, w: 3504, h: 2336, bbox: [0.3516, 0.0582, 0.6364, 0.4401], url: SHEET_A, isLocal: false, sizes: ['8', '8.5', '9', '9.5', '10', '10.5', '11', '12', '13'], specs: ['Plushfoam sole', 'CUSHION', 'Breathable knit', 'UPPER', 'Recycled laces', 'ECO'], callouts: ['ENGINEERED FROST KNIT', 'PLUSHFOAM NITRO CORE', 'ICE-GRIP RUBBER TREAD'], pins: [[40, 42, 'tl'], [56, 70, 'tr'], [28, 80, 'bl']], desc: 'Sub-zero engineered knit paired with reactive nitrogen foam for crisp winter tarmac.', rating: '4.8 ★ · 94 VERIFIED', modelGlb: '/uploads/models/01-polar-glide.glb', modelRotY: null },
  { num: '02', themeName: 'Aqua', model: 'Wave Shift', cat: 'Running', gender: 'women', price: 156, isNew: true, w: 3504, h: 2336, bbox: [0.6815, 0.5214, 0.9823, 0.9264], url: SHEET_B, isLocal: false, sizes: ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5'], specs: ['Hydro-vent mesh', 'AIRFLOW', 'Wave rocker plate', 'PROPULSION', 'Bio EVA', 'ECO'], callouts: ['HYDRO-VENT MONOFILAMENT', 'WAVE ROCKER GEOMETRY', 'HIGH-REBOUND HEEL'], pins: [[42, 40, 'tl'], [60, 68, 'tr'], [24, 72, 'bl']], desc: 'Tidal propulsion plate and open-cell airflow mesh engineered for effortless tempo miles.', rating: '4.9 ★ · 128 VERIFIED', modelGlb: '/uploads/models/02-wave-shift.glb', modelRotY: Math.PI },
  { num: '03', themeName: 'Olive', model: 'Moss Trail', cat: 'Running', gender: 'men', price: 144, isNew: false, w: 3504, h: 2336, bbox: [0.3482, 0.0539, 0.6501, 0.4572], url: SHEET_B, isLocal: false, sizes: ['8', '8.5', '9', '9.5', '10', '11', '11.5', '12', '13'], specs: ['Vibram lug outsole', 'TRACTION', 'Ripstop weave', 'SHELL', 'Kevlar cord', 'LACE'], callouts: ['WEATHERED RIPSTOP WEAVE', 'DUAL-DENSITY TRAIL CORE', 'MULTI-DIRECTIONAL LUGS'], pins: [[38, 44, 'tl'], [56, 70, 'tr'], [34, 84, 'bl']], desc: 'All-terrain ripstop architecture built for slick ridge paths and wet city cobblestones.', rating: '4.7 ★ · 76 VERIFIED', modelGlb: '/uploads/models/03-moss-trail.glb', modelRotY: Math.PI },
  { num: '04', themeName: 'Volt', model: 'Volt Surge', cat: 'Running', gender: 'unisex', price: 162, isNew: false, w: 2048, h: 1360, bbox: [0.166, 0.0824, 0.832, 0.9294], url: VOLT_SINGLE, isLocal: false, sizes: ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '12'], specs: ['Carbon fork plate', 'ENERGY', 'Reflective yarn', 'NIGHT', 'Nitrogen pod', 'CUSHION'], callouts: ['REFLECTIVE NIGHT-WEAVE', 'CARBON FORK PROPULSION', 'NITROGEN REBOUND POD'], pins: [[40, 42, 'tl'], [56, 66, 'tr'], [26, 76, 'bl']], desc: 'High-voltage nocturnal runner with full-length carbon fork and high-contrast volt telemetry.', rating: '5.0 ★ · 214 VERIFIED', modelGlb: '/uploads/models/04-volt-surge.glb', modelRotY: null },
  { num: '05', themeName: 'Sandstone', model: 'Dune Pacer', cat: 'Sneakers', gender: 'men', price: 138, isNew: false, w: 3504, h: 2336, bbox: [0.016, 0.0557, 0.3168, 0.4572], url: SHEET_B, isLocal: false, sizes: ['8', '8.5', '9', '9.5', '10', '10.5', '11', '12'], specs: ['Suede overlay', 'TEXTURE', 'Sculpted EVA', 'MIDSOLE', 'Cork insole', 'FIT'], callouts: ['BRUSHED DESERT SUEDE', 'ANATOMICAL CORK INSOLE', 'SCULPTED DUNE MIDSOLE'], pins: [[36, 46, 'tl'], [56, 42, 'tr'], [42, 76, 'bl']], desc: 'Sun-baked suede panels layered over desert-toned open knit for all-day architectural comfort.', rating: '4.8 ★ · 88 VERIFIED', modelGlb: '/uploads/models/05-dune-pacer.glb', modelRotY: Math.PI },
  { num: '06', themeName: 'Ember', model: 'Aero Drift', cat: 'Sneakers', gender: 'unisex', price: 140, isNew: false, w: 3504, h: 2336, bbox: [0.0297, 0.0591, 0.3162, 0.4392], url: SHEET_A, isLocal: false, sizes: ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '11.5', '12', '13'], specs: ['Plushfoam sole', 'CUSHION', 'Breathable knit', 'UPPER', 'Recycled laces', 'ECO'], callouts: ['FEATHERLIGHT KNIT UPPER', 'DUAL-ZONE ARCH LOCK', 'PLUSHFOAM SCULPTED SOLE'], pins: [[42, 40, 'tl'], [56, 56, 'tr'], [36, 78, 'bl']], desc: 'Featherlight knit upper on a sculpted foam sole. Built for long runs and everyday city miles.', rating: '4.9 ★ · 312 VERIFIED', modelGlb: '/uploads/models/06-aero-drift.glb', modelRotY: null },
  { num: '07', themeName: 'Coral', model: 'Reef Dash', cat: 'Running', gender: 'women', price: 152, isNew: true, w: 3504, h: 2336, bbox: [0.0291, 0.5248, 0.3162, 0.9084], url: SHEET_A, isLocal: false, sizes: ['7', '7.5', '8', '8.5', '9', '9.5', '10'], specs: ['Aero-knit cage', 'LOCKDOWN', 'Dual-density foam', 'SPRING', 'Zero-dye yarn', 'ECO'], callouts: ['AERO-KNIT LOCKDOWN', 'SPRING-TOE PROPULSION', 'CORAL TACTILE OUTSOLE'], pins: [[40, 42, 'tl'], [66, 68, 'tr'], [32, 80, 'bl']], desc: 'Vibrant coral speed trainer tuned for quick cadence transitions and featherweight energy return.', rating: '4.9 ★ · 142 VERIFIED', modelGlb: '/uploads/models/07-reef-dash.glb', modelRotY: Math.PI },
  { num: '08', themeName: 'Rose', model: 'Bloom Rise', cat: 'Sneakers', gender: 'women', price: 142, isNew: true, w: 3504, h: 2336, bbox: [0.3482, 0.5214, 0.6501, 0.9255], url: SHEET_B, isLocal: false, sizes: ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5'], specs: ['Cloud-loft collar', 'PLUSH', 'Silk-touch mesh', 'UPPER', 'Gum bevel', 'GRIP'], callouts: ['CLOUD-LOFT HEEL COLLAR', 'SILK-TOUCH ENGINEERED MESH', 'BEVELED GUM OUTSOLE'], pins: [[28, 28, 'tl'], [56, 52, 'tr'], [38, 82, 'bl']], desc: 'Soft rose gradients wrapped around a plush anatomical collar and sculpted elevation sole.', rating: '4.8 ★ · 109 VERIFIED', modelGlb: '/uploads/models/08-bloom-rise.glb', modelRotY: Math.PI },
  { num: '09', themeName: 'Burgundy', model: 'Ruby Pulse', cat: 'Sneakers', gender: 'women', price: 146, isNew: false, w: 3504, h: 2336, bbox: [0.6809, 0.0539, 0.9823, 0.4572], url: SHEET_B, isLocal: false, sizes: ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11'], specs: ['Oxblood nubuck', 'CRAFT', 'Kinetic heel clip', 'SUPPORT', 'Ortho-foam', 'FIT'], callouts: ['OXBLOOD MICRO-NUBUCK', 'KINETIC HEEL STABILIZER', 'ORTHO-FOAM FOOTBED'], pins: [[44, 44, 'tl'], [24, 62, 'bl'], [56, 52, 'tr']], desc: 'Deep oxblood tonal textures balanced with a stabilizing heel cradle for urban endurance.', rating: '4.8 ★ · 97 VERIFIED', modelGlb: '/uploads/models/09-ruby-pulse.glb', modelRotY: Math.PI },
  { num: '10', themeName: 'Lavender', model: 'Lilac Float', cat: 'Running', gender: 'women', price: 149, isNew: false, w: 3504, h: 2336, bbox: [0.6747, 0.0591, 0.9623, 0.4401], url: SHEET_A, isLocal: false, sizes: ['7', '7.5', '8', '8.5', '9', '9.5', '10'], specs: ['Zero-gravity foam', 'LIFT', 'Seamless vamp', 'KNIT', 'Flex grooves', 'BEND'], callouts: ['SEAMLESS LILAC VAMP', 'ZERO-GRAVITY MIDSOLE', 'FLEX-GROOVE FOREFOOT'], pins: [[58, 48, 'tr'], [32, 68, 'bl'], [64, 78, 'tr']], desc: 'Weightless neutral cushion silhouette calibrated for soft landings and effortless recovery strides.', rating: '4.9 ★ · 118 VERIFIED', modelGlb: '/uploads/models/10-lilac-float.glb', modelRotY: Math.PI },
  { num: '11', themeName: 'Navy', model: 'Dusk Racer', cat: 'Running', gender: 'men', price: 158, isNew: false, w: 3504, h: 2336, bbox: [0.3527, 0.524, 0.6364, 0.9092], url: SHEET_A, isLocal: false, sizes: ['8', '8.5', '9', '9.5', '10', '10.5', '11', '11.5', '12', '13'], specs: ['Midnight weave', 'STEALTH', 'Gold-plated shank', 'TORQUE', 'Wet-grip rubber', 'GRIP'], callouts: ['MIDNIGHT AERO WEAVE', 'GOLD TORQUE SHANK', 'WET-TARMAC RUBBER'], pins: [[42, 42, 'tl'], [52, 68, 'tr'], [30, 80, 'bl']], desc: 'Midnight-navy tempo silhouette accented with gold hardware telemetry and wet-surface grip.', rating: '4.9 ★ · 185 VERIFIED', modelGlb: '/uploads/models/11-dusk-racer.glb', modelRotY: Math.PI },
  { num: '12', themeName: 'Panda', model: 'Mono Flux', cat: 'Sneakers', gender: 'unisex', price: 140, isNew: true, w: 3504, h: 2336, bbox: [0.016, 0.5231, 0.3168, 0.9264], url: SHEET_B, isLocal: false, sizes: ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '12', '13'], specs: ['Monochrome leather', 'CONTRAST', 'Cupped EVA sole', 'BASE', 'Waxed cotton', 'LACE'], callouts: ['HIGH-CONTRAST FULL GRAIN', 'CUPPED MONO EVA BASE', 'WAXED COTTON LACES'], pins: [[40, 46, 'tl'], [56, 74, 'tr'], [46, 34, 'bl']], desc: 'Stark obsidian-and-chalk architectural contrast built on a low-profile sculpted cup sole.', rating: '4.9 ★ · 276 VERIFIED', modelGlb: '/uploads/models/12-mono-flux.glb', modelRotY: Math.PI },
  { num: '13', themeName: 'Sandstone', model: 'Ridge Chelsea', cat: 'Boots', gender: 'men', price: 210, isNew: true, w: 819, h: 567, bbox: [0, 0, 1, 1], url: '/uploads/images/boot-chelsea.png', isLocal: true, sizes: ['8', '8.5', '9', '9.5', '10', '10.5', '11', '12', '13'], specs: ['Goodyear storm welt', 'SOLE', 'Waxed calfskin', 'UPPER', 'Cork memory bed', 'COMFORT'], callouts: ['WAXED FULL-GRAIN CALFSKIN', 'CORK MEMORY FOOTBED', 'GOODYEAR STORM WELT'], pins: [[22, 56, 'tl'], [50, 64, 'tr'], [34, 86, 'bl']], desc: 'Hand-burnished full-grain calfskin sculpted over an ergonomic Goodyear storm welt. Built for rain-slicked avenues and gallery openings.', rating: '4.9 ★ · 164 VERIFIED', modelGlb: '/uploads/models/13-ridge-chelsea.glb', modelRotY: Math.PI },
  { num: '14', themeName: 'Burgundy', model: 'Velvet Penny', cat: 'Loafers', gender: 'women', price: 168, isNew: true, w: 840, h: 365, bbox: [0, 0, 1, 1], url: '/uploads/images/loafer-penny.png', isLocal: true, sizes: ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5'], specs: ['Commando lug sole', 'TRACTION', 'Glazed box calf', 'UPPER', 'Hand-sewn apron', 'CRAFT'], callouts: ['GLAZED OXBLOOD BOX CALF', 'HAND-STITCHED PENNY STRAP', 'LIGHTWEIGHT COMMANDO LUG'], pins: [[24, 44, 'tl'], [58, 34, 'tr'], [50, 82, 'bl']], desc: 'Architectural oxblood penny loafer uniting hand-stitched moccasin craft with an elevated, featherlight lug outsole.', rating: '4.9 ★ · 112 VERIFIED', modelGlb: '/uploads/models/14-velvet-penny.glb', modelRotY: Math.PI },
  { num: '15', themeName: 'Rose', model: 'Dune Sculpt', cat: 'Sandals', gender: 'women', price: 145, isNew: false, w: 758, h: 259, bbox: [0, 0, 1, 1], url: '/uploads/images/sandal-mule.png', isLocal: true, sizes: ['7', '7.5', '8', '8.5', '9', '9.5', '10'], specs: ['Flared architectural heel', 'BALANCE', 'Butter nappa', 'UPPER', 'Padded memory bed', 'SOFT'], callouts: ['PADDED CONTOUR FOOTBED', 'SUPPLE BLUSH NAPPA ARCH', 'FLARED SCULPTED HEEL'], pins: [[30, 36, 'tl'], [64, 44, 'tr'], [14, 66, 'bl']], desc: 'Minimalist sculptural mule crafted from butter-soft nappa leather atop a balanced flared heel silhouette.', rating: '4.8 ★ · 89 VERIFIED', modelGlb: '/uploads/models/15-dune-sculpt.glb', modelRotY: Math.PI },
  { num: '16', themeName: 'Navy', model: 'Nocturne Derby', cat: 'Formal', gender: 'men', price: 195, isNew: true, w: 983, h: 388, bbox: [0, 0, 1, 1], url: '/uploads/images/formal-derby.png', isLocal: true, sizes: ['8.5', '9', '9.5', '10', '10.5', '11', '11.5', '12', '13'], specs: ['Blake-stitched leather', 'SOLE', 'Italian reverse suede', 'UPPER', 'Calfskin lining', 'LINING'], callouts: ['OPEN-LACED DERBY QUARTERS', 'MIDNIGHT ITALIAN SUEDE', 'BLAKE-STITCHED LEATHER WELT'], pins: [[44, 26, 'tl'], [72, 54, 'tr'], [34, 82, 'bl']], desc: 'Midnight Italian suede plain-toe derby finished with a slim stacked heel and supple full-grain calfskin lining.', rating: '5.0 ★ · 138 VERIFIED', modelGlb: '/uploads/models/16-nocturne-derby.glb', modelRotY: Math.PI },
];

async function main() {
  console.log('Seeding AERO DRIFT Atelier database...');

  // 1. Admin user
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@aeroatelier.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'AeroAdmin2026!';
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: { passwordHash, name: 'Atelier Director' },
    create: {
      email: adminEmail,
      passwordHash,
      name: 'Atelier Director',
      role: 'ADMIN',
    },
  });

  // 2. Themes
  for (const theme of THEMES) {
    await prisma.theme.upsert({
      where: { name: theme.name },
      update: theme,
      create: theme,
    });
  }

  // 3. Sizes
  const sizeMap = new Map<string, { id: string; stockNum: number }>();
  for (const s of SIZES) {
    const rec = await prisma.size.upsert({
      where: { us: s.us },
      update: {
        eu: s.eu,
        cm: s.cm,
        defaultStock: s.defaultStock,
        sortOrder: s.sortOrder,
      },
      create: {
        us: s.us,
        eu: s.eu,
        cm: s.cm,
        defaultStock: s.defaultStock,
        sortOrder: s.sortOrder,
      },
    });
    sizeMap.set(s.us, { id: rec.id, stockNum: s.stockNum });
  }

  // 4. Products + Inventory
  const productMap = new Map<string, { id: string; model: string; themeName: string; price: number }>();
  for (let i = 0; i < PRODUCTS.length; i++) {
    const p = PRODUCTS[i];
    const prod = await prisma.product.upsert({
      where: { num: p.num },
      update: {
        model: p.model,
        themeName: p.themeName,
        cat: p.cat,
        gender: p.gender,
        price: p.price,
        isNew: p.isNew,
        w: p.w,
        h: p.h,
        bbox: p.bbox,
        url: p.url,
        isLocal: p.isLocal,
        specs: p.specs,
        callouts: p.callouts,
        pins: p.pins,
        desc: p.desc,
        rating: p.rating,
        modelGlb: p.modelGlb,
        modelRotY: p.modelRotY,
        sortOrder: i + 1,
        active: true,
      },
      create: {
        num: p.num,
        model: p.model,
        themeName: p.themeName,
        cat: p.cat,
        gender: p.gender,
        price: p.price,
        isNew: p.isNew,
        w: p.w,
        h: p.h,
        bbox: p.bbox,
        url: p.url,
        isLocal: p.isLocal,
        specs: p.specs,
        callouts: p.callouts,
        pins: p.pins,
        desc: p.desc,
        rating: p.rating,
        modelGlb: p.modelGlb,
        modelRotY: p.modelRotY,
        sortOrder: i + 1,
        active: true,
      },
    });

    productMap.set(p.num, { id: prod.id, model: prod.model, themeName: prod.themeName, price: prod.price });

    for (const us of p.sizes) {
      const sz = sizeMap.get(us);
      if (!sz) continue;
      await prisma.productSize.upsert({
        where: { productId_sizeId: { productId: prod.id, sizeId: sz.id } },
        update: {},
        create: {
          productId: prod.id,
          sizeId: sz.id,
          stock: sz.stockNum,
        },
      });
    }
  }

  // 5. Promo codes
  const promos = [
    {
      code: 'AERO20',
      description: '20% off flagship drop',
      discountType: PromoDiscountType.PERCENT,
      discountValue: 20,
      minSubtotal: 0,
      active: true,
      maxUses: 500,
    },
    {
      code: 'DRIFT10',
      description: '10% off any order',
      discountType: PromoDiscountType.PERCENT,
      discountValue: 10,
      minSubtotal: 0,
      active: true,
      maxUses: 1000,
    },
    {
      code: 'ATELIER30',
      description: '$30 off orders $180+',
      discountType: PromoDiscountType.FIXED,
      discountValue: 30,
      minSubtotal: 180,
      active: true,
      maxUses: 200,
    },
  ];

  for (const promo of promos) {
    await prisma.promoCode.upsert({
      where: { code: promo.code },
      update: promo,
      create: promo,
    });
  }

  // 6. Seed sample orders (idempotent via orderNumber)
  const sampleOrders = [
    {
      orderNumber: 'AD-94817',
      customerName: 'Elena Vance',
      customerAddress: '118 Mercer St, Loft 4A · New York, NY 10012',
      delivery: 'express',
      payRail: 'VISA •••• 4242',
      promoCode: 'AERO20',
      status: OrderStatus.DELIVERED,
      items: [{ num: '06', sizeUs: '9', qty: 1 }, { num: '04', sizeUs: '9.5', qty: 1 }],
    },
    {
      orderNumber: 'AD-94818',
      customerName: 'Marcus Sterling',
      customerAddress: '8420 Melrose Pl · Los Angeles, CA 90069',
      delivery: 'standard',
      payRail: 'EXPRESS PAY BIOMETRIC',
      promoCode: null,
      status: OrderStatus.AIR_TRANSIT,
      items: [{ num: '13', sizeUs: '10.5', qty: 1 }],
    },
    {
      orderNumber: 'AD-94819',
      customerName: 'Sora Takahashi',
      customerAddress: '5-7-21 Minami-Aoyama · Minato-ku, Tokyo',
      delivery: 'express',
      payRail: 'VISA •••• 4242',
      promoCode: 'ATELIER30',
      status: OrderStatus.QC_INSPECT,
      items: [{ num: '16', sizeUs: '10', qty: 1 }, { num: '14', sizeUs: '8', qty: 1 }],
    },
  ];

  for (const ord of sampleOrders) {
    const existing = await prisma.order.findUnique({ where: { orderNumber: ord.orderNumber } });
    if (existing) continue;

    let subtotal = 0;
    const itemCreates: Array<{
      productId: string;
      productNum: string;
      productModel: string;
      themeName: string;
      sizeUs: string;
      unitPrice: number;
      qty: number;
    }> = [];

    for (const it of ord.items) {
      const p = productMap.get(it.num);
      if (!p) continue;
      subtotal += p.price * it.qty;
      itemCreates.push({
        productId: p.id,
        productNum: it.num,
        productModel: p.model,
        themeName: p.themeName,
        sizeUs: it.sizeUs,
        unitPrice: p.price,
        qty: it.qty,
      });
    }

    const discount =
      ord.promoCode === 'AERO20'
        ? Math.round(subtotal * 0.2)
        : ord.promoCode === 'ATELIER30'
          ? 30
          : 0;
    const shippingCost = ord.delivery === 'express' ? 15 : 0;
    const total = Math.max(0, subtotal - discount + shippingCost);
    const earnedPoints = Math.max(180, total * 2);

    await prisma.order.create({
      data: {
        orderNumber: ord.orderNumber,
        customerName: ord.customerName,
        customerAddress: ord.customerAddress,
        delivery: ord.delivery,
        payRail: ord.payRail,
        promoCode: ord.promoCode,
        subtotal,
        discount,
        shippingCost,
        total,
        earnedPoints,
        status: ord.status,
        items: { create: itemCreates },
      },
    });
  }

  console.log('Seed complete: 1 admin, 12 themes, 12 sizes, 16 products, 3 promos, 3 sample orders.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

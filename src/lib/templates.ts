import type { Audience, Format, Music, Narrator, VideoStyle, VideoType } from './types'

export type TemplateCat = 'Ertaklar' | "Ta'lim" | 'Biznes' | 'Bayramlar' | 'Tarix' | 'Seriyalar'

export type Template = {
  id: string
  title: string
  cat: TemplateCat
  desc: string
  idea: string
  type: VideoType
  style: VideoStyle
  format: Format
  duration: number
  audience: Audience
  narrator: Narrator
  music: Music
  uses: number
  trend?: boolean
  g: number
}

export const TEMPLATE_CATS: (TemplateCat | 'Hammasi')[] = ['Hammasi', 'Ertaklar', "Ta'lim", 'Biznes', 'Bayramlar', 'Tarix', 'Seriyalar']

export const TEMPLATES: Template[] = [
  { id: 'tp-mehnat', title: 'Halol mehnat ertagi', cat: 'Ertaklar', desc: 'Bola va uning mushukchasi mehnat qadrini anglaydi', idea: "Ali ismli bola va mushukcha haqida halol mehnat haqida ertak", type: 'Multfilm', style: '3D multfilm', format: '16:9', duration: 3, audience: 'Bolalar', narrator: 'Bobo (ertakchi)', music: 'Quvnoq', uses: 2400, trend: true, g: 0 },
  { id: 'tp-zumrad', title: 'Zumrad va Qimmat', cat: 'Ertaklar', desc: "Mehnatsevarlik va dangasalik haqidagi xalq ertagi", idea: "Zumrad nomli qiz va uning singlisi haqida mehnatsevarlik haqida xalq ertagi", type: 'Multfilm', style: 'Kitob rasmi', format: '16:9', duration: 5, audience: 'Bolalar', narrator: 'Bobo (ertakchi)', music: 'Milliy', uses: 1900, trend: true, g: 3 },
  { id: 'tp-uyqu', title: 'Uyqu oldi ertagi', cat: 'Ertaklar', desc: "Farzandingiz ismi bilan sokin ertak", idea: "Madina nomli qiz va oy haqida sokin uyqu oldi ertak", type: 'Multfilm', style: '2D rasm', format: '9:16', duration: 3, audience: 'Bolalar', narrator: 'Ayol diktor', music: 'Sokin', uses: 1500, g: 5 },
  { id: 'tp-kasr', title: 'Kasrlar — oson dars', cat: "Ta'lim", desc: "Boshlang'ich sinf uchun matematika", idea: "Boshlang'ich sinf o'quvchilari uchun kasrlar haqida qiziqarli dars", type: "Ta'limiy", style: '2D rasm', format: '16:9', duration: 3, audience: 'Bolalar', narrator: 'Ayol diktor', music: 'Quvnoq', uses: 1300, g: 1 },
  { id: 'tp-quyosh', title: 'Quyosh tizimi sayohati', cat: "Ta'lim", desc: 'Sayyoralar bo\'ylab qiziqarli sayohat', idea: "Bolalar uchun quyosh tizimi haqida qiziqarli dars", type: "Ta'limiy", style: '3D multfilm', format: '16:9', duration: 5, audience: 'Bolalar', narrator: 'Erkak diktor', music: 'Sarguzasht', uses: 980, g: 2 },
  { id: 'tp-ingliz', title: 'Ingliz tili: hayvonlar', cat: "Ta'lim", desc: "So'z yodlash uchun qisqa multfilm", idea: "Bolalar uchun ingliz tilida hayvonlar nomlari haqida dars", type: "Ta'limiy", style: 'Plastilin', format: '9:16', duration: 1, audience: 'Bolalar', narrator: 'Ayol diktor', music: 'Quvnoq', uses: 870, g: 4 },
  { id: 'tp-non', title: 'Novvoyxona reklamasi', cat: 'Biznes', desc: '30 soniyalik issiq non reklamasi', idea: 'Issiq tandir noni haqida reklama', type: 'Reklama', style: 'Realistik', format: '9:16', duration: 1, audience: 'Kattalar', narrator: 'Erkak diktor', music: 'Milliy', uses: 3100, trend: true, g: 0 },
  { id: 'tp-kafe', title: 'Kafe: yangi menyu', cat: 'Biznes', desc: 'Taomlar va narxlar bilan Reels', idea: "Oilaviy kafemiz yangi menyusi haqida reklama", type: 'Reklama', style: '3D multfilm', format: '9:16', duration: 1, audience: 'Kattalar', narrator: 'Ayol diktor', music: 'Quvnoq', uses: 1800, g: 3 },
  { id: 'tp-kurs', title: "O'quv markaz reklamasi", cat: 'Biznes', desc: "Kursga yozilish uchun chaqiruv", idea: "Ingliz tili o'quv markazi kurslari haqida reklama", type: 'Reklama', style: '2D rasm', format: '9:16', duration: 1, audience: 'Kattalar', narrator: 'Erkak diktor', music: 'Sarguzasht', uses: 1200, g: 1 },
  { id: 'tp-navruz', title: "Navro'z tabrigi", cat: 'Bayramlar', desc: "Sumalak, bahor va oilaviy dasturxon", idea: "Navro'z bayrami va bahor haqida oilaviy tabrik", type: 'Multfilm', style: '3D multfilm', format: '9:16', duration: 1, audience: 'Kattalar', narrator: 'Ayol diktor', music: 'Milliy', uses: 2200, trend: true, g: 4 },
  { id: 'tp-tugilgan', title: "Tug'ilgan kun tabrigi", cat: 'Bayramlar', desc: "Yaqiningiz ismi bilan shaxsiy tabrik", idea: "Onajonim uchun mehr haqida tug'ilgan kun tabrigi", type: 'Multfilm', style: '2D rasm', format: '9:16', duration: 1, audience: 'Kattalar', narrator: 'Erkak diktor', music: 'Quvnoq', uses: 1600, g: 5 },
  { id: 'tp-ipak', title: "Buyuk ipak yo'li", cat: 'Tarix', desc: "Karvonlar, Samarqand va Buxoro", idea: "Buyuk ipak yo'li haqida tarixiy hikoya", type: 'Kino uslubi', style: 'Realistik', format: '16:9', duration: 10, audience: 'Kattalar', narrator: 'Erkak diktor', music: 'Milliy', uses: 760, g: 2 },
  { id: 'tp-ulugbek', title: 'Mirzo Ulug\'bek rasadxonasi', cat: 'Tarix', desc: 'Yulduzlar va ilm haqida hikoya', idea: "Mirzo Ulug'bek va rasadxona haqida tarixiy hikoya", type: 'Kino uslubi', style: 'Kitob rasmi', format: '16:9', duration: 5, audience: 'Kattalar', narrator: 'Bobo (ertakchi)', music: 'Sokin', uses: 640, g: 1 },
  { id: 'tp-momiq', title: 'Mushukcha Momiq (seriya)', cat: 'Seriyalar', desc: "YouTube uchun haftalik multserial", idea: "Mushukcha Momiq va do'stlari haqida sarguzasht", type: 'Multfilm', style: '3D multfilm', format: '16:9', duration: 5, audience: 'Bolalar', narrator: "Diktor yo'q", music: 'Sarguzasht', uses: 1100, trend: true, g: 5 },
]

export const templateById = (id: string | null | undefined) => TEMPLATES.find((t) => t.id === id)

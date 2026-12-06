// Mise en forme des montants, dates et numéros (français, Madagascar).

const ESPACE = ' ' // espace fine insécable entre les milliers

export function nombre(n, decimales = 0) {
  const v = Number(n) || 0
  const [entier, frac] = Math.abs(v).toFixed(decimales).split('.')
  const groupes = entier.replace(/\B(?=(\d{3})+(?!\d))/g, ESPACE)
  return (v < 0 ? '−' : '') + groupes + (frac && Number(frac) !== 0 ? ',' + frac : '')
}

export function ariary(n) {
  return nombre(Math.round(Number(n) || 0)) + ' Ar'
}

export function pourcent(p) {
  const v = Number(p) || 0
  return (Math.abs(v - Math.round(v)) < 0.05 ? Math.round(v) : v.toFixed(1).replace('.', ',')) + ' %'
}

const z = (n) => String(n).padStart(2, '0')

export function date(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return `${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()}`
}

export function dateHeure(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return `${date(iso)} à ${z(d.getHours())} h ${z(d.getMinutes())}`
}

// Date du jour au format des champs <input type="date"> (heure locale).
export function aujourdhuiISO() {
  const d = new Date()
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
}

export const MOIS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
]

// Téléphone malgache : 10 chiffres, affiché « 034 12 345 67 ».
export function chiffres(t) {
  return String(t || '').replace(/\D/g, '')
}

export function telephone(t) {
  const c = chiffres(t)
  if (c.length !== 10) return t || ''
  return `${c.slice(0, 3)} ${c.slice(3, 5)} ${c.slice(5, 8)} ${c.slice(8)}`
}

// Saisie d'un montant : accepte « 45 000 », « 45000 », « 45.000 ».
export function lireMontant(texte) {
  const c = String(texte ?? '').replace(/[\s  .]/g, '').replace(',', '.')
  if (c === '') return null
  const v = Number(c)
  return Number.isFinite(v) ? v : NaN
}

export function lireQuantite(texte) {
  const c = String(texte ?? '').replace(/[\s  ]/g, '').replace(',', '.')
  if (c === '') return null
  const v = Number(c)
  return Number.isFinite(v) ? v : NaN
}

export function trimestreDe(iso) {
  const d = iso ? new Date(iso) : new Date()
  return { annee: d.getFullYear(), trimestre: Math.floor(d.getMonth() / 3) + 1 }
}

export function libellePeriode(p) {
  if (!p) return ''
  return `T${p.trimestre} ${p.annee}`
}

export function cleePeriode(p) {
  return `${p.annee}-T${p.trimestre}`
}

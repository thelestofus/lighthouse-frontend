const LOWER = 'abcdefghjkmnpqrstuvwxyz'
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const DIGITS = '23456789'
const ALPHABET = LOWER + UPPER + DIGITS
const GROUPS = 4
const GROUP_SIZE = 4

export type RandomSource = (values: Uint32Array<ArrayBuffer>) => Uint32Array<ArrayBuffer>

const browserRandom: RandomSource = (values) => {
  crypto.getRandomValues(values)
  return values
}

function complete(password: string): boolean {
  return [LOWER, UPPER, DIGITS].every((set) => [...password].some((char) => set.includes(char)))
}

function draw(random: RandomSource): string {
  const values = random(new Uint32Array(GROUPS * GROUP_SIZE))
  const chars = [...values].map((value) => ALPHABET[value % ALPHABET.length])
  return Array.from({ length: GROUPS }, (_, group) => chars.slice(group * GROUP_SIZE, (group + 1) * GROUP_SIZE).join('')).join('-')
}

export function temporaryPassword(random: RandomSource = browserRandom): string {
  let password = draw(random)
  while (!complete(password)) password = draw(random)
  return password
}

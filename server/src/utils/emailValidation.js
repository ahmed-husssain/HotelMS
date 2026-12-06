/**
 * Shared Backend Email Format & Common Domain-Typo Validator
 * Prevents saving mistyped domains like @gamil.com, @gmial.com, @yaho.com, etc.
 */

const DOMAIN_TYPO_MAP = {
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yhoo.com': 'yahoo.com',
  'hotmal.com': 'hotmail.com',
  'hotmial.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'iclod.com': 'icloud.com',
}

function validateEmailDomain(email) {
  const clean = String(email || '').trim().toLowerCase()
  if (!clean) return 'Email address is required.'

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
  if (!emailRegex.test(clean)) {
    return 'Please enter a valid email address (e.g. name@gmail.com).'
  }

  const domain = clean.split('@')[1]
  if (domain && DOMAIN_TYPO_MAP[domain]) {
    return `Did you mean @${DOMAIN_TYPO_MAP[domain]}? Please fix "@${domain}".`
  }

  return null
}

module.exports = { validateEmailDomain }

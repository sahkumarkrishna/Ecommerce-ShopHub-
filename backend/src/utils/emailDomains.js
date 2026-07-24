const FREE_EMAIL_DOMAINS = [
  'gmail.com', 'yahoo.com', 'yahoo.co.in', 'yahoo.co.uk', 'yahoo.co.in',
  'hotmail.com', 'hotmail.co.in', 'outlook.com', 'outlook.co.in',
  'live.com', 'live.co.in', 'msn.com', 'aol.com',
  'protonmail.com', 'proton.me', 'zoho.com', 'yandex.com',
  'mail.com', 'icloud.com', 'me.com', 'mac.com',
  'gmx.com', 'gmx.net', 'fastmail.com', 'tutanota.com',
  'rediffmail.com', 'inbox.com', 'email.com',
  '163.com', '126.com', 'qq.com',
];

function isFreeEmailDomain(email) {
  const domain = email.split('@')[1]?.toLowerCase();
  return FREE_EMAIL_DOMAINS.includes(domain);
}

module.exports = { FREE_EMAIL_DOMAINS, isFreeEmailDomain };

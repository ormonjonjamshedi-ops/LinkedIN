function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function validUrl(value) {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password;
}

// Ба одамони дигар email ва passwordHash-ро намефиристем.
function userCard(user) {
  const { id, firstName, lastName, headline, location, avatarUrl } = user;
  return { id, firstName, lastName, headline, location, avatarUrl };
}

module.exports = { text, validUrl, userCard };

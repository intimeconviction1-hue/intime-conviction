export function signatureRedaction(auteur) {
  return /^rédaction d[’']intime conviction$/iu.test(auteur.trim());
}

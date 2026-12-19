import { sign, verify, createPublicKey, createPrivateKey } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export function signer(bytes, key) {
  const k=createPrivateKey(key);
  if(k.asymmetricKeyType!=='ed25519') throw Error('Clé Ed25519 obligatoire');
  return sign(null,bytes,k).toString('base64');
}
export function verifierSignature(bytes, signature, key) {
  const k=typeof key==='string' && !key.trim().startsWith('-----BEGIN')
    ? createPublicKey({key:Buffer.from(key.trim(),'base64'),format:'der',type:'spki'})
    : createPublicKey(key);
  if(k.asymmetricKeyType!=='ed25519') throw Error('Clé Ed25519 obligatoire');
  if(typeof signature!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(signature)) return false;
  return verify(null,bytes,k,Buffer.from(signature,'base64'));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [action,manifest,key,out]=process.argv.slice(2);
  if(action!=='signer'||!manifest||!key||!out) throw Error('Usage : signer MANIFESTE CLÉ_PRIVÉE SIGNATURE');
  writeFileSync(out,signer(readFileSync(manifest),readFileSync(key))+'\n',{flag:'wx',mode:0o600});
}

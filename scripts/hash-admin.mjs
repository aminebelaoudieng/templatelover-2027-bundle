import { randomBytes, scryptSync } from 'node:crypto'
const chunks=[]
for await(const chunk of process.stdin)chunks.push(chunk)
const password=Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/,'')
if(password.length<16||password.length>512){console.error('Use a password of 16 to 512 characters.');process.exit(1)}
const salt=randomBytes(16)
console.log('scrypt$'+salt.toString('hex')+'$'+scryptSync(password,salt,64).toString('hex'))

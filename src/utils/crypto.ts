import Bun from 'bun';

const ENCRYPT_KEY = 'thisisamagicstr';

export const md5 = (str: string): string => new Bun.CryptoHasher('md5').update(str).digest('hex');

export const md5WithSalt = (str: string): string => md5((str || '') + ENCRYPT_KEY);

// // Encrypt
// export const aesEncrypt = (str: string): string => AES.encrypt(str, ENCRYPT_KEY).toString();
//
// // Decrypt
// export const aesDecrypt = (str: string): string => AES.decrypt(str, ENCRYPT_KEY).toString(Utf8);
//
// export const hmacSHA256Base64 = (str: string, key: string): string => HmacSHA256(str, key).toString(Base64);
//
// export const getSHA1 = (str: string): string => SHA1(str).toString();

// https://stackoverflow.com/questions/64772232/openssl-encrypt-decrypt-with-cryptojs

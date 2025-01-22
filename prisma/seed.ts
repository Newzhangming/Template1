import { PrismaClient } from '@prisma/client';
import { exit } from 'node:process';

import { md5WithSalt } from '../src/utils/crypto.ts';

const prisma = new PrismaClient();

async function initUser() {
  const ids = [
    '2de5bf95-f8e5-40de-86fb-b083672ad869',
    '9d582b87-23e7-4a13-8c24-30f06027a290',
    'c1d9f618-c93d-4f71-8fe1-eaa9519977a5',
    '42a30f53-53df-4eec-8dea-fc18f6005e98',
    '551c577b-c55f-4d16-b5ae-0d0984ceb32a',
    '9bdad67e-7198-4ad4-949c-e335bc0a36b6',
    'b5f420ec-c95b-490f-910d-9bd3074a6fb7',
    'aafd4a8d-cfa2-40ac-9685-b2eff53a58b5',
    '020fd8a0-2907-4798-ba25-82915ecc59e1',
    '8b89afb6-82d1-48d0-9b93-dbcef50bc12d',
  ];

  for (let i = 0; i < ids.length; i++) {
    await prisma.user.upsert({
      where: { id: ids[i] },
      update: { id: ids[i], name: `user${i + 1}`, password: md5WithSalt(ids[i].slice(0, 8)), desc: `我是用户${i + 1}` },
      create: { id: ids[i], name: `user${i + 1}`, password: md5WithSalt(ids[i].slice(0, 8)), desc: `我是用户${i + 1}` },
    });
  }
}

async function main() {
  await Promise.all([
    // 用户
    initUser(),
  ]);
}

main()
  .then(async () => {
    console.log('seed success');
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    exit(1);
  });

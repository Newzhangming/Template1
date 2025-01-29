import Bun from 'bun';
import XLSX from 'xlsx';

import prisma from '../src/client/prisma.ts';

const path = '/Users/kenny/Documents/施工_施工总承包项目经理带2个业绩.xlsx';
const file = Bun.file(path);
const buffer = await file.arrayBuffer();
const workbook = XLSX.read(buffer);
const sheet_name_list = workbook.SheetNames;
const xlData = XLSX.utils.sheet_to_json(workbook.Sheets[sheet_name_list[2]], { header: 1 }) as [];

const promises = [];

for (const item of xlData) {
  if (item) {
    promises.push(
      prisma.task1.upsert({
        create: { proj_no: item[7], proj_name: item[8] },
        update: { proj_no: item[7], proj_name: item[8] },
        where: { proj_name: item[8] },
      }),
    );
  }
}

await Promise.all(promises);

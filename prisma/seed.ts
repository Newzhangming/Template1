import { PrismaClient } from '@prisma/client';
import { exit } from 'node:process';

import { md5WithSalt } from '../src/utils/crypto.ts';

const prisma = new PrismaClient();

// 初始化用户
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

// 统计每个经理的个人业绩数量，并将结果更新到manager表中的proj_count字段中。
async function countMgrProjects() {
  const managers = await prisma.manager1.findMany({
    select: { id: true, projects: { select: { project: { select: { id: true } } } } },
    where: { proj_count: { equals: 0 } }, // 如果要统计全部，就注释这个where条件即可
  });
  const promises = [];
  for (const manager of managers) {
    if (manager.projects.length > 0) {
      promises.push(prisma.manager1.update({ where: { id: manager.id }, data: { proj_count: manager.projects.length } }));
    }
  }
  await Promise.all(promises);
}

// project tech kpi
async function initProjectTechKpi() {
  const techKpi = await prisma.projectTechKPI.findMany({
    select: { proj_id: true, data_level: true },
    where: { kpi_type: '施工' },
  });
  const promises = [];
  for (const kpi of techKpi) {
    if (kpi?.proj_id) {
      let conclusion: string | undefined = undefined;
      if (kpi.data_level === 'A' || kpi.data_level === 'B') {
        conclusion = 'pass';
      } else if (kpi.data_level === 'C') {
        conclusion = 'pending';
      }
      promises.push(prisma.project.update({ where: { id: kpi.proj_id }, data: { id: kpi.proj_id, conclusion } }));
    }
  }
  await Promise.all(promises);
}

async function duplicateManager() {
  const one = await prisma.manager1.findMany({ select: { id: true, name: true }, where: { id_card: { equals: '--' } } });

  const records = [];
  for (const item of one) {
    const count = await prisma.manager1.count({ where: { name: item.name } });
    if (count > 1) {
      records.push({ id: item.id, name: item.name, count });
    }
  }
  // console.log({ total: records.length, data: records });
}

// 如何某个项目由二级建造师负责，就把该项目标记为报废
async function setScrapProject() {
  // const projects = await prisma.project.findMany({
  //   select: { id: true, manager_id: true },
  //   where: { manager_id: { not: null }, conclusion: null },
  // });
  // const mgrIds = projects.map((item) => item.manager_id!);
  // console.log('mgrIds count:', mgrIds.length);
  // const uniqueManagerIds = [...new Set(mgrIds)];
  // console.log('uniqueManagerIds count:', uniqueManagerIds.length);
  // const managerIds = await prisma.manager1.findMany({
  //   select: { id: true },
  //   where: {
  //     id: { in: uniqueManagerIds },
  //     cert_name: '二级注册建造师',
  //   },
  // });
  // console.log('managerIds count:', managerIds.length);
  // const promises = [];
  // for (const project of projects) {
  //   const manager = managerIds.find((item) => item.id === project.manager_id);
  //   if (manager) {
  //     promises.push(prisma.project.update({ where: { id: project.id, manager_id: manager.id }, data: { conclusion: 'scrap', remark: '项目由二级建造师负责，标记为不可用' } }));
  //   }
  // }
  // console.log('project matched count:', promises.length);
  // await Promise.all(promises);
}

async function syncProject() {
  const managerIds = await prisma.project.findMany({
    select: { id: true, proj_name: true, acceptance_filings: { select: { id: true, project: { select: { managers: { select: { manager: { select: { id: true } } } } } } } } },
    skip: 0,
    take: 1000,
    where: {
      acceptance_filings: {
        some: {
          project: {
            managers: {
              some: {
                manager: {},
              },
            },
          },
        },
      },
    },
  });
  const promises = [];
  for (const project of managerIds) {
    for (const af of project.acceptance_filings) {
      if (af.project?.managers.length === 1) {
        const af_id_manager_id = { af_id: af.id, manager_id: af.project.managers[0].manager.id };
        promises.push(prisma.aFsOnManagers.upsert({ select: { assigned_at: true }, where: { af_id_manager_id }, create: af_id_manager_id, update: af_id_manager_id }));
      }
    }
  }
  await Promise.all(promises);
}

// 更新证书状态
async function updateCertStatus() {
  await prisma.manager1.updateMany({
    where: {
      cert_name: { equals: '二级注册建造师' },
      id_card: { not: { equals: '--' } },
      cert_status: null,
      lending_no: { not: null },
      lending_to: { not: null },
      valid_date: { not: null },
    },
    data: { cert_status: '有效' },
  });
}

async function main() {
  await Promise.all([
    // 用户
    // initUser(),
    // syncProject(),
    // 因为迁移过 manager 到 manager1，下面的数据没有测试过，先不要执行
    // countMgrProjects(),
    // initProjectTechKpi(),
    // setScrapProject(),
    updateCertStatus(),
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

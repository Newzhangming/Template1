import { Prisma, PrismaClient, type Project } from '@prisma/client';
import { exit } from 'node:process';

import { md5WithSalt } from '../src/utils/crypto.ts';
import { toNullableDate } from '../src/utils/date.ts';
import { getProvinceName } from '../src/utils/strings.ts';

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

async function initArea() {
  const areas = [
    { id: '11d1474e-34ec-45f9-b98e-e52308a6b2b5', name: '江西' },
    { id: '15f27e4b-4d0d-4838-a180-52dd99fbedd1', name: '湖南' },
    { id: '451b37e4-5d0d-44ab-8ded-f79a2902cfda', name: '浙江' },
    { id: 'e6d89c1a-0125-4808-aae5-9f76162c6ea3', name: '山东' },
    { id: '274e5fc3-3668-48ec-a3e2-90ad76f99ce1', name: '北京' },
  ];
  const promises = [];
  for (const item of areas) {
    promises.push(prisma.area.upsert({ where: item, update: item, create: item }));
  }
  await Promise.all(promises);
}

async function initProjectRole() {
  const roles = [
    { id: 'bc864c20-f7b0-4023-97cc-f45acd1a8ccb', area_id: '11d1474e-34ec-45f9-b98e-e52308a6b2b5', name: '钢结构技术负责人', duration: 4, amount: 8 }, // 江西
    { id: '860a5249-7b8f-449c-9de7-c8ca3ee6e855', area_id: '11d1474e-34ec-45f9-b98e-e52308a6b2b5', name: '双B房建带业绩挂项目(一年)', duration: 12, amount: 7 }, // 江西
    { id: 'a3e31678-b828-4978-969c-8b95948bb0e3', area_id: '11d1474e-34ec-45f9-b98e-e52308a6b2b5', name: '市政B级技术负责人', duration: 4, amount: 15 }, // 江西
    { id: '78416955-9bbc-4791-9973-f5a09f14d037', area_id: '15f27e4b-4d0d-4838-a180-52dd99fbedd1', name: '单B级房建技术负责人', duration: 4, amount: 7 }, // 湖南
    { id: '4f405260-0744-41dd-b4f1-ba20f3ccd1c8', area_id: '15f27e4b-4d0d-4838-a180-52dd99fbedd1', name: '市政C级技术负责人', duration: 4, amount: 12 }, // 湖南
    { id: '9a3295dd-b93b-4c4c-9975-7d5dfaaddac5', area_id: '451b37e4-5d0d-44ab-8ded-f79a2902cfda', name: '双B房建技术负责人', duration: 3, amount: 12 }, // 浙江
    { id: '61c1f57a-98f6-4995-9391-3f65510e1605', area_id: 'e6d89c1a-0125-4808-aae5-9f76162c6ea3', name: '市政+房建B级技术负责人', duration: 1, amount: 5 }, // 山东
    { id: '009c47bf-3c8d-4e68-8d57-9e2ceb5d6c12', area_id: '274e5fc3-3668-48ec-a3e2-90ad76f99ce1', name: '市政+房建B级技术负责人', duration: 3, amount: 10 }, // 北京
  ];

  const promises = [];
  for (const item of roles) {
    promises.push(prisma.projectRole.upsert({ where: { id: item.id }, update: item, create: item }));
  }
  await Promise.all(promises);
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

async function countMgrExperiences() {
  const managers = await prisma.manager1.findMany({
    select: { id: true, experiences: { select: { company: { select: { id: true, name: true } } } } },
    where: { exp_count: { equals: 0 } }, // 如果要统计全部，就注释这个where条件即可
  });
  const promises = [];
  for (const manager of managers) {
    const companyNames = new Set();
    for (const exp of manager.experiences) {
      if (exp?.company?.name) {
        companyNames.add(exp.company.name);
      }
    }
    if (companyNames.size > 0) {
      promises.push(prisma.manager1.update({ where: { id: manager.id }, data: { exp_count: companyNames.size } }));
    }
  }
  await Promise.all(promises);
}

// 项目经理个人业绩技术指标
async function countMgrTechKPI() {
  const managers = await prisma.manager1.findMany({
    select: { id: true, mgr_tech_kpis: { select: { id: true } } },
    where: { proj_count: { gt: 0 } }, // 如果要统计全部，就注释这个where条件即可
  });
  console.log('managers.length===', managers.length);
  const promises = [];
  for (const manager of managers) {
    if (manager.mgr_tech_kpis.length > 0) {
      promises.push(prisma.manager1.update({ where: { id: manager.id }, data: { tech_kpi_count: manager.mgr_tech_kpis.length } }));
    }
  }
  console.log('promises.length----', promises.length);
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

async function setScrapProject2() {
  const projects = await prisma.project.findMany({
    select: { id: true, proj_name: true, proj_no: true },
    // where: { conclusion: null, winning_bidder: { some: { data_level: { equals: 'C' } } } },
    where: { conclusion: null, data_level: 'C' },
  });
  console.log('project:', projects);
  console.log('project matched count:', projects.length);
  const projIds = projects.map((item) => item.id);
  const promises = [];
  for (const id of projIds) {
    promises.push(prisma.project.update({ where: { id }, data: { conclusion: 'scrap', remark: '项目数据等级不达标，标记为不可用' } }));
  }
  await Promise.all(promises);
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

// 更新证书状态
async function updateMgrLendingProvince() {
  const managers = await prisma.manager1.findMany({
    select: { id: true, lending_no: true },
    where: { lending_province: null },
  });

  console.log('managers.length', managers.length);

  const promises = [];

  for (const manager of managers) {
    if (manager.lending_no) {
      const isChineseChar = /^[\u4e00-\u9fa5]/.test(manager.lending_no);
      if (!isChineseChar) continue;
      promises.push(prisma.manager1.update({ where: { id: manager.id }, data: { lending_province: getProvinceName(manager.lending_no) } }));
    }
  }

  await Promise.all(promises);
}

async function changeManagerIdCard() {
  const managers = await prisma.manager1.findMany({
    select: { id: true, name: true, id_card: true },
    where: { id_card: { endsWith: 'x' } },
  });

  console.log('manages===', managers);

  for (const manager of managers) {
    const promises = [];
    const oldId = manager.id;
    const newMgr = await prisma.manager1.findFirst({
      select: { id: true },
      where: { id_card: manager.id_card.replace(/x$/, 'X') },
    });
    if (newMgr?.id) {
      // 项目经理与工程项目多对多关系
      const [oldMgrProj, newMgrProj] = await Promise.all([
        prisma.managersOnProjects.findMany({ select: { project_id: true, manager_id: true }, where: { manager_id: oldId } }),
        prisma.managersOnProjects.findMany({ select: { project_id: true, manager_id: true }, where: { manager_id: newMgr.id } }),
      ]);
      console.log('项目经理与工程项目多对多关系====', manager.name, oldMgrProj.length, newMgrProj.length);
      if (oldMgrProj.length > 0 && newMgrProj.length === 0) {
        promises.push(prisma.managersOnProjects.updateMany({ where: { manager_id: oldId }, data: { manager_id: newMgr.id } }));
      } else {
        for (const oldItem of oldMgrProj) {
          for (const newItem of newMgrProj) {
            if (oldItem.project_id === newItem.project_id) {
              promises.push(prisma.managersOnProjects.delete({ where: { manager_id_project_id: { manager_id: oldId, project_id: oldItem.project_id } } }));
            } else {
              promises.push(
                prisma.managersOnProjects.update({
                  where: { manager_id_project_id: { manager_id: oldId, project_id: newItem.project_id } },
                  data: { manager_id: newMgr.id, project_id: newItem.project_id },
                }),
              );
            }
          }
        }
      }

      // 项目经理与施工许可
      const [oldCPsMgr, newCPsMgr] = await Promise.all([
        prisma.cPsOnManagers.findMany({ select: { cp_id: true, manager_id: true }, where: { manager_id: oldId } }),
        prisma.cPsOnManagers.findMany({ select: { cp_id: true, manager_id: true }, where: { manager_id: newMgr.id } }),
      ]);
      console.log('项目经理与施工许可====', manager.name, oldCPsMgr.length, newCPsMgr.length);
      if (oldCPsMgr.length > 0 && newCPsMgr.length === 0) {
        promises.push(prisma.cPsOnManagers.updateMany({ where: { manager_id: oldId }, data: { manager_id: newMgr.id } }));
      } else {
        for (const oldItem of oldCPsMgr) {
          for (const newItem of newCPsMgr) {
            if (oldItem.cp_id === newItem.cp_id) {
              promises.push(prisma.cPsOnManagers.delete({ where: { cp_id_manager_id: { manager_id: oldId, cp_id: oldItem.cp_id } } }));
            } else {
              promises.push(
                prisma.cPsOnManagers.update({
                  where: { cp_id_manager_id: { manager_id: oldId, cp_id: newItem.cp_id } },
                  data: { manager_id: newMgr.id, cp_id: newItem.cp_id },
                }),
              );
            }
          }
        }
      }

      // 项目经理竣工验收备案
      const [oldAfsMgr, newAfsMgr] = await Promise.all([
        prisma.aFsOnManagers.findMany({ select: { af_id: true, manager_id: true }, where: { manager_id: oldId } }),
        prisma.aFsOnManagers.findMany({ select: { af_id: true, manager_id: true }, where: { manager_id: newMgr.id } }),
      ]);
      console.log('项目经理竣工验收备案====', manager.name, oldAfsMgr.length, newAfsMgr.length);
      if (oldAfsMgr.length > 0 && newAfsMgr.length === 0) {
        promises.push(prisma.aFsOnManagers.updateMany({ where: { manager_id: oldId }, data: { manager_id: newMgr.id } }));
      } else {
        for (const oldItem of oldAfsMgr) {
          for (const newItem of newAfsMgr) {
            if (oldItem.af_id === newItem.af_id) {
              promises.push(prisma.aFsOnManagers.delete({ where: { af_id_manager_id: { manager_id: oldId, af_id: oldItem.af_id } } }));
            } else {
              promises.push(
                prisma.aFsOnManagers.update({
                  where: { af_id_manager_id: { manager_id: oldId, af_id: newItem.af_id } },
                  data: { manager_id: newMgr.id, af_id: newItem.af_id },
                }),
              );
            }
          }
        }
      }

      // 项目经理与公司多对多关系
      const [oldMgrCom, newMgrCom] = await Promise.all([
        prisma.managersOnCompanies.findMany({ select: { company_id: true, manager_id: true }, where: { manager_id: oldId } }),
        prisma.managersOnCompanies.findMany({ select: { company_id: true, manager_id: true }, where: { manager_id: newMgr.id } }),
      ]);
      console.log('项目经理与公司多对多关系====', manager.name, oldMgrCom.length, newMgrCom.length);
      if (oldMgrCom.length > 0 && newMgrCom.length === 0) {
        promises.push(prisma.managersOnCompanies.updateMany({ where: { manager_id: oldId }, data: { manager_id: newMgr.id } }));
      } else {
        for (const oldItem of oldMgrCom) {
          for (const newItem of newMgrCom) {
            if (oldItem.company_id === newItem.company_id) {
              promises.push(prisma.managersOnCompanies.delete({ where: { manager_id_company_id: { manager_id: oldId, company_id: oldItem.company_id } } }));
            } else {
              promises.push(
                prisma.managersOnCompanies.update({
                  where: { manager_id_company_id: { manager_id: oldId, company_id: newItem.company_id } },
                  data: { manager_id: newMgr.id, company_id: newItem.company_id },
                }),
              );
            }
          }
        }
      }

      // 项目招投标信息表;
      promises.push(prisma.winningBidder.updateMany({ where: { manager_id: oldId }, data: { manager_id: newMgr.id } }));

      // 项目经理业绩技术指标表
      const [oldMgrKPI, newMgrKPI] = await Promise.all([
        prisma.managerTechKPI.findMany({ select: { id: true, kpi_no: true, manager_id: true }, where: { manager_id: oldId } }),
        prisma.managerTechKPI.findMany({ select: { id: true, kpi_no: true, manager_id: true }, where: { manager_id: newMgr.id } }),
      ]);
      console.log('项目经理业绩技术指标表====', manager.name, oldMgrKPI.length, newMgrKPI.length);
      if (oldMgrKPI.length > 0 && newMgrKPI.length === 0) {
        promises.push(prisma.managerTechKPI.updateMany({ where: { manager_id: oldId }, data: { manager_id: newMgr.id } }));
      } else {
        for (const oldItem of oldMgrKPI) {
          for (const newItem of newMgrKPI) {
            if (oldItem.kpi_no === newItem.kpi_no) {
              promises.push(prisma.managerTechKPI.delete({ where: { id: oldItem.id } }));
            } else {
              promises.push(prisma.managerTechKPI.update({ where: { id: oldItem.id }, data: { manager_id: newMgr.id } }));
            }
          }
        }
      }

      // 项目经理经历
      const [oldMgrExp, newMgrExp] = await Promise.all([
        prisma.managerExperience.findMany({ select: { id: true, company_id: true, cert_id: true, manager_id: true }, where: { manager_id: oldId } }),
        prisma.managerExperience.findMany({ select: { id: true, company_id: true, cert_id: true, manager_id: true }, where: { manager_id: newMgr.id } }),
      ]);
      console.log('项目经理经历====', manager.name, oldMgrExp.length, newMgrExp.length);
      if (oldMgrExp.length > 0 && newMgrExp.length === 0) {
        promises.push(prisma.managerExperience.updateMany({ where: { manager_id: oldId }, data: { manager_id: newMgr.id } }));
      } else {
        for (const oldExp of oldMgrExp) {
          for (const newExp of newMgrExp) {
            if (oldExp.company_id === newExp.company_id && oldExp.cert_id === newExp.cert_id) {
              promises.push(prisma.managerExperience.delete({ where: { id: oldExp.id } }));
            } else {
              promises.push(prisma.managerExperience.update({ where: { id: oldExp.id }, data: { manager_id: newMgr.id } }));
            }
          }
        }
      }

      // 施工许可
      promises.push(prisma.constructionPermit.updateMany({ where: { manager_id: oldId }, data: { manager_id: newMgr.id } }));
      // 项目经理证书
      const [oldMgrCert, newMgrCert] = await Promise.all([
        prisma.managerCert.findMany({ select: { id: true, cert_name: true, manager_id: true }, where: { manager_id: oldId } }),
        prisma.managerCert.findMany({ select: { id: true, cert_name: true, manager_id: true }, where: { manager_id: newMgr.id } }),
      ]);
      console.log('项目经理证书====', manager.name, oldMgrCert.length, newMgrCert.length);
      if (oldMgrCert.length > 0 && newMgrCert.length === 0) {
        promises.push(prisma.managerCert.updateMany({ where: { manager_id: oldId }, data: { manager_id: newMgr.id } }));
      } else {
        for (const oldCert of oldMgrCert) {
          for (const newCert of newMgrCert) {
            if (oldCert.cert_name === newCert.cert_name) {
              promises.push(prisma.managerCert.delete({ where: { id: oldCert.id } }));
            } else {
              promises.push(prisma.managerCert.update({ where: { id: oldCert.id }, data: { manager_id: newMgr.id } }));
            }
          }
        }
      }
    }

    await Promise.all(promises);
    await prisma.manager1.delete({ where: { id: oldId } });
  }
}

// 湖南省的用人要求是：项目数据等级为A或B就行
async function queryForHunan() {
  const managers = await prisma.manager1.findMany({
    select: { id: true, name: true, id_card: true, lending_no: true },
    where: {
      major: { equals: '工程监理' },
      projects: {
        some: {
          project: {
            total_area: { gt: 60000 },
            data_level: { in: ['A', 'B'] },
          },
        },
      },
    },
  });
  console.log(managers.length);
}

// 查询没有证书的项目经理(certs为空)
async function queryManager() {
  const managers = await prisma.manager1.findMany({
    select: { name: true, id_card: true },
    where: {
      name: { not: { contains: '/' } },
      id_card: { not: { equals: '--' } },
      certs: { none: {} },
    },
  });
  console.log('managers.length===', managers.length);
}

async function updateProjectDateLogic() {
  const where: Prisma.ProjectWhereInput = {
    deleted: 'no',
    date_logic: 0,
    // winning_bidder: { every: { wb_date: null } },
    // contracts: { every: { sign_date: null } },
    // acceptance_filings: { every: { proj_start_date: null, af_date: null } },
    // construction_permits: { every: { cp_date: null } },
  };
  const select: Prisma.ProjectSelect = {
    id: true,
    winning_bidder: { select: { wb_date: true } },
    contracts: { select: { sign_date: true } },
    acceptance_filings: { select: { proj_start_date: true, af_date: true } },
    construction_permits: { select: { cp_date: true } },
  };
  const prismaArgs: Prisma.ProjectFindFirstArgs = { select, where, take: 2000 };
  type extraTypes = {
    winning_bidder: [{ wb_date: string }];
    contracts: [{ sign_date: string }];
    construction_permits: [{ cp_date: string }];
    acceptance_filings: [{ proj_start_date: string; af_date: string }];
  };
  const results: Partial<(Project & extraTypes) | null>[] = await prisma.project.findMany(prismaArgs);
  const promises = [];
  for (const result of results) {
    if (result) {
      const wbDate = toNullableDate(result?.winning_bidder?.[0]?.wb_date);
      // 合同登记日期
      const contDate = toNullableDate(result?.contracts?.[0]?.sign_date);
      // 施工许可日期
      const cpDate = toNullableDate(result?.construction_permits?.[0]?.cp_date);
      // 实际开工日期
      const actualDate = toNullableDate(result?.acceptance_filings?.[0]?.proj_start_date);
      // 竣工验收日期
      const afDate = toNullableDate(result?.acceptance_filings?.[0]?.af_date);
      // 判断条件： 招投标日期要小于等于合同登记日期，合同登记日期要小于等于施工许可日期，施工许可日期要小于等于实际开工日期，实际开工日期要小于竣工验收日期，那date_logic就等于 1，否则就等于 -1
      const date_logic = wbDate && contDate && cpDate && actualDate && afDate ? (wbDate <= contDate && contDate <= cpDate && cpDate <= actualDate && actualDate < afDate ? 1 : -1) : -1;
      console.log('date_logic====', date_logic);
      promises.push(prisma.project.update({ where: { id: result.id }, data: { date_logic } }));
    }
  }

  await Promise.all(promises);

  console.log('results.length====', results.length);

  // const updateResult = await prisma.project.updateMany({
  //   where: {
  //     date_logic: 0,
  //     winning_bidder: { every: { wb_date: null } },
  //     contracts: { every: { sign_date: null } },
  //     acceptance_filings: { every: { proj_start_date: null, af_date: null } },
  //     construction_permits: { every: { cp_date: null } },
  //   },
  //   data: { date_logic: -1 },
  // });
  // console.log('updateResult.count===', updateResult.count);
}

async function main() {
  await Promise.all([
    // 用户
    // initUser(),
    // queryManager(),
    // queryForHunan(),
    // initArea(),
    // initProjectRole(),
    // syncProject(),
    // countMgrExperiences(),
    // updateMgrLendingProvince(),
    // countMgrProjects(),
    // countMgrTechKPI(),
    // 因为迁移过 manager 到 manager1，下面的数据没有测试过，先不要执行
    // setScrapProject2(),
    // initProjectTechKpi(),
    // setScrapProject(),
    // updateCertStatus(),
    // changeManagerIdCard(),
    // updateProjectDateLogic(),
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

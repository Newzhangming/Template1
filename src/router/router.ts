import { Hono } from 'hono';
import { poweredBy } from 'hono/powered-by';
import { secureHeaders } from 'hono/secure-headers';

import { AcceptanceFilingController } from '../controllers/acceptance-filing.ts';
import { AreaController } from '../controllers/area.ts';
import { CompanyController } from '../controllers/company.ts';
import { ConditionController } from '../controllers/condition.ts';
import { ConstructionPermitController } from '../controllers/construction-permit.ts';
import { ContractController } from '../controllers/contract.ts';
import { FastGPTController } from '../controllers/fastgpt.ts';
import { ManagerController } from '../controllers/manager.ts';
import { ProjectController } from '../controllers/project.ts';
import { ProjectRoleController } from '../controllers/project-role.ts';
import { ProjectTechKpiController } from '../controllers/project-tech-kpi.ts';
import { TaskController } from '../controllers/task.ts';
import { UserController } from '../controllers/user.ts';
import { WinningBidderController } from '../controllers/winning-bidder.ts';
import { checkAccess } from './access.ts';
import { counterLogger, payloadLogger } from './logger.ts';
import { checkToken } from './token.ts';

const app = new Hono();
app.use(secureHeaders());
app.use(poweredBy());

const afController = new AcceptanceFilingController();
const area = new AreaController();
const company = new CompanyController();
const condition = new ConditionController();
const cpController = new ConstructionPermitController();
const contract = new ContractController();
const fastGPT = new FastGPTController();
const manager = new ManagerController();
const project = new ProjectController();
const projRole = new ProjectRoleController();
const projTechKpi = new ProjectTechKpiController();
const task = new TaskController();
const user = new UserController();
const wbController = new WinningBidderController();

// 根据 .env 里的配置的 method 与 path 进行匹配，并打印请求体
app.use('*', payloadLogger);
app.use('*', counterLogger);

// 用人地区
app.get('/v1/area', checkAccess, checkToken, area.findFirst);
app.get('/v1/areas', checkAccess, checkToken, area.findMany);

// 用人单位需要的业绩类别（项目经理在项目中担任的角色）
app.get('/v1/project-role', checkAccess, checkToken, projRole.findFirst);
app.get('/v1/project-roles', checkAccess, checkToken, projRole.findMany);

// 用人条件
app.get('/v1/condition', checkAccess, checkToken, condition.findFirst);
app.get('/v1/conditions', checkAccess, checkToken, condition.findMany);
app.delete('/v1/condition', checkAccess, checkToken, condition.delete);

// 用户登录
app.post('/v1/user/login', checkAccess, user.login);
app.get('/v1/user', checkAccess, checkToken, user.findFirst);
app.get('/v1/users', checkAccess, checkToken, user.findMany);

// 采集任务
app.get('/v1/tasks', checkAccess, checkToken, task.findMany);
app.post('/v1/task', checkAccess, checkToken, task.create);
app.post('/v1/tasks', checkAccess, checkToken, task.createMany);
app.put('/v1/task', checkAccess, checkToken, task.update);
app.delete('/v1/task', checkAccess, checkToken, task.delete);
// RPA 使用，不能使用 auth 验证
app.get('/v1/task', checkAccess, task.findFirst);
// RPA 使用，不能使用 auth 验证
app.get('/v1/tasks/status', checkAccess, task.findManyStatus);
// RPA 使用，不能使用 auth 验证
app.patch('/v1/task', checkAccess, task.patch);

// 项目工程
app.get('/v1/project', checkAccess, checkToken, project.findFirst);
app.get('/v1/project/tiny-list', checkAccess, checkToken, project.findList);
// RPA 使用，不能使用 auth 验证
app.post('/v1/project/upsert', checkAccess, project.upsert);
// RPA 使用，不能使用 auth 验证
app.post('/v1/project/company/upsert', checkAccess, project.companyUpsert);
// RPA 使用，不能使用 auth 验证
app.post('/v1/project/unit/upsert', checkAccess, project.unitUpsert);

// 项目中标
app.post('/v1/winning-bidder/upsert', checkAccess, wbController.upsert);

// 项目合同
app.post('/v1/contract/upsert', checkAccess, contract.upsert);

// 项目施工许可合同
app.post('/v1/construction-permit/upsert', checkAccess, cpController.upsert);

// 项目竣工验收备案
app.post('/v2/acceptance-filing/upsert', checkAccess, afController.upsert);

// 项目业绩技术指标
app.post('/v2/project-tech-kpi/upsert', checkAccess, projTechKpi.upsertV2);
app.post('/v1/project-tech-kpi/upsert', checkAccess, projTechKpi.upsert);

// 项目经理
app.get('/v1/managers', checkAccess, checkToken, manager.findMany);
app.get('/v1/manager', checkAccess, checkToken, manager.findFirst);
app.post('/v1/manager', checkAccess, checkToken, manager.create);
app.delete('/v1/manager', checkAccess, checkToken, manager.delete);
app.put('/v1/manager', checkAccess, checkToken, manager.update);
app.put('/v1/manager/replace', checkAccess, checkToken, manager.replace);
// RPA 使用，不能使用 auth 验证
app.post('/v1/manager/upsert', checkAccess, manager.upsert);
app.post('/v2/manager/upsert', checkAccess, manager.upsertV2);
// RPA 使用，不能使用 auth 验证
app.get('/v1/manager/deformity', checkAccess, manager.findManyDeformity);
// RPA 使用，不能使用 auth 验证
app.patch('/v1/manager', checkAccess, manager.patch);
app.patch('/v2/manager', checkAccess, manager.patchV2);
// RPA 使用，不能使用 auth 验证
app.get('/v1/manager/no_cert_names', checkAccess, manager.noCertNames);
// RPA 使用，不能使用 auth 验证
app.get('/v1/manager/no-lending-to', checkAccess, manager.noLendingTo);

// 施工单位
app.get('/v1/companies', checkAccess, checkToken, company.findMany);
// RPA 使用，不能使用 auth 验证
app.get('/v1/company-names', checkAccess, company.findManyNames);
app.get('/v1/company', checkAccess, checkToken, company.findFirst);
app.post('/v1/company', checkAccess, checkToken, company.create);
app.delete('/v1/company', checkAccess, checkToken, company.delete);
app.put('/v1/company', checkAccess, checkToken, company.update);
// RPA 使用，不能使用 auth 验证
app.post('/v1/company/upsert', checkAccess, company.upsert);
// RPA 使用，不能使用 auth 验证
app.patch('/v1/company', checkAccess, company.patch);

// 调用智能体
app.post('/v1/fastgpt', checkAccess, fastGPT.entrance);

export default app;

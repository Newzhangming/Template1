import { Hono } from 'hono';
import { poweredBy } from 'hono/powered-by';
import { secureHeaders } from 'hono/secure-headers';

import { AcceptanceFilingController } from '../controllers/acceptance-filing.ts';
import { CompanyController } from '../controllers/company.ts';
import { ConstructionPermitController } from '../controllers/construction-permit.ts';
import { ContractController } from '../controllers/contract.ts';
import { FastGPTController } from '../controllers/fastgpt.ts';
import { ManagerController } from '../controllers/manager.ts';
import { ProjectController } from '../controllers/project.ts';
import { TaskController } from '../controllers/task.ts';
import { UserController } from '../controllers/user.ts';
import { WinningBidderController } from '../controllers/winning-bidder.ts';
import { checkAccess } from './access.ts';
import { checkToken } from './token.ts';

const app = new Hono();
app.use(secureHeaders());
app.use(poweredBy());

const afController = new AcceptanceFilingController();
const company = new CompanyController();
const cpController = new ConstructionPermitController();
const contract = new ContractController();
const fastGPT = new FastGPTController();
const manager = new ManagerController();
const project = new ProjectController();
const task = new TaskController();
const user = new UserController();
const wbController = new WinningBidderController();

// 用户登录
app.use('/v1/user/login', checkAccess);
app.post('/v1/user/login', user.login);
app.use('/v1/user/*', checkAccess, checkToken);
app.use('/v1/users/*', checkAccess, checkToken);
app.get('/v1/user', user.findFirst);
app.get('/v1/users', user.findMany);

// 采集任务
app.use('/v1/tasks', checkAccess);
app.use('/v1/task', checkAccess);
app.get('/v1/tasks', task.findMany);
app.get('/v1/task', task.findFirst);
app.get('/v1/tasks/status', task.findManyStatus);
app.post('/v1/task', task.create);
app.put('/v1/task', task.update);
// RPA 使用，不能使用 auth 验证
app.patch('/v1/task', task.patch);

// 项目工程
app.use('/v1/projects', checkAccess);
app.use('/v1/project/tiny-list', checkAccess, checkToken);
app.get('/v1/projects', project.findMany);
app.get('/v1/project', project.findFirst);
app.get('/v1/project/tiny-list', project.findTinyList);
app.post('/v1/project', project.create);
app.post('/v1/project/upsert', project.upsert);
app.post('/v1/project/unit/upsert', project.unitUpsert);
app.post('/v1/project/company/upsert', project.companyUpsert);

// 项目中标
app.use('/v1/winning-bidders', checkAccess);
app.use('/v1/winning-bidder', checkAccess);
app.post('/v1/winning-bidder/upsert', wbController.upsert);

// 项目合同
app.use('/v1/contracts', checkAccess);
app.use('/v1/contract', checkAccess);
app.post('/v1/contract/upsert', contract.upsert);

// 项目施工许可合同
app.use('/v1/construction-permits', checkAccess);
app.use('/v1/construction-permit', checkAccess);
app.post('/v1/construction-permit/upsert', cpController.upsert);

// 项目竣工验收备案
app.use('/v1/acceptance-filings', checkAccess);
app.use('/v1/acceptance-filing', checkAccess);
app.post('/v1/acceptance-filing/upsert', afController.upsert);

// 项目经理
app.use('/v1/managers', checkAccess);
app.use('/v1/manager', checkAccess);
app.get('/v1/managers', manager.findMany);
app.get('/v1/manager', manager.findFirst);
app.post('/v1/manager', manager.create);
app.delete('/v1/manager', manager.delete);
app.put('/v1/manager', manager.update);
app.post('/v1/manager/upsert', manager.upsert);

// 施工单位
app.use('/v1/companies', checkAccess);
app.use('/v1/company', checkAccess);
app.get('/v1/companies', company.findMany);
app.get('/v1/company', company.findFirst);
app.post('/v1/company', company.create);
app.delete('/v1/company', company.delete);
app.put('/v1/company', company.update);
app.post('/v1/company/upsert', company.upsert);

// 调用智能体
app.use('/v1/fastgpt', checkAccess);
app.post('/v1/fastgpt', fastGPT.entrance);

export default app;

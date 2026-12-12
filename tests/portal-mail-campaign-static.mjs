import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('admin/mail.html'),ui=read('admin/js/admin-ui.mjs'),worker=read('supabase/functions/portal-mail-campaign/index.ts'),sql=read('supabase/migrations/20261211190000_portal_mail_campaigns.sql');
assert.match(html,/id="admin-secure" hidden/);assert.match(html,/data-admin-module="mail.js"/);assert.match(ui,/"mail.html","이메일 관리"/);
assert.match(worker,/identity!=="schedule"/);assert.match(worker,/PORTAL_CAMPAIGN_SEND_ENABLED/);assert.match(worker,/withMailQuota/);assert.match(worker,/Idempotency-Key/);assert.match(worker,/WORKER_INTERRUPTED/);
assert.match(sql,/unique\(request_id,scheduled_at\)/);assert.match(sql,/primary key\(campaign_id,user_id\)/);assert.match(sql,/enabled boolean not null default false/);
execFileSync(process.execPath,['--check',new URL('../admin/js/mail.js',import.meta.url).pathname]);
console.log('PASS: source safety and JS syntax');
